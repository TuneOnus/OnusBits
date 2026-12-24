import { z } from 'zod';
import { config } from '../config';

// Paid access to the AI interviewer, through OnusBuy: TuneOnus's one checkout, Razorpay account and webhook.
// OnusBuy keeps the orders, payments and refunds. Nothing is copied here, so a refund can't be missed.
// Test Mode on staging only.

/** What is sold. OnusBuy sets the price; an answer about anything else is not believed. */
export const ITEM = { sku: 'ai-access-test', title: 'AI interviewer', amount: 100, currency: 'INR' } as const;

const STAGING = 'https://tuneonus-api-staging.onrender.com';
const checkoutUrl = z.string().regex(/^https:\/\/onusbuy-checkout-staging\.[a-z0-9-]+\.workers\.dev\/#[a-f0-9-]{36}\.[a-f0-9]{64}$/);

type Client = { base: string; secret: string; request: typeof fetch };
let client: Client | undefined;
const log = (what: string) => console.warn(`OnusBuy: ${what}`); // fixed words only: no ids, secrets or addresses

/** Called once at startup. Anything but the complete staging setup leaves it off: the rest of the API still runs. */
export function installOnusBuy(env: Record<string, string | undefined> = process.env, request: typeof fetch = fetch) {
  client = undefined;
  known.clear();
  const base = env.ONUSBUY_URL ?? '', secret = env.ONUSBUY_PRODUCT_SECRET ?? '';
  if (!base && !secret) return false;
  const refused = env.DATABASE_ENV !== 'staging' ? 'this is not staging'
    : base !== STAGING ? 'ONUSBUY_URL is not the staging address'
    : !/^\w{32,128}$/.test(secret) || secret === config.webSecret ? 'ONUSBUY_PRODUCT_SECRET is missing, malformed or shared'
    : null;
  log(refused ? `off, ${refused}` : 'on, Test Mode');
  if (!refused) client = { base, secret, request };
  return !refused;
}
export const selling = () => client !== undefined;

/** none: can buy. review: money arrived that gave no access, and a person has to look. */
export type State = 'none' | 'paid' | 'review';
export class Unavailable extends Error {}

async function call(path: 'sessions' | 'confirmation', body: object) {
  if (!client) throw new Unavailable();
  try {
    const res = await client.request(`${client.base}/onusbuy/v1/${path}`, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(path === 'sessions' ? 60_000 : 8_000),
      headers: { authorization: `Bearer ${client.secret}`, 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
    return { status: res.status, body: (await res.json().catch(() => null)) as unknown };
  } catch {
    log('no answer');
    throw new Unavailable();
  }
}

const purchaseOf = (customer: string) => `ai-${customer}`;
const confirmation = z.object({
  product: z.string(), purchase: z.string(), customer: z.string(), sku: z.string(), amount: z.number(), currency: z.string(),
  paid: z.boolean(), payment: z.string().nullable(), review: z.boolean(), refunded: z.number(),
});

async function ask(customer: string): Promise<State> {
  const { status, body } = await call('confirmation', { purchase: purchaseOf(customer) });
  if (status === 404) return 'none'; // the checkout was never opened
  const answer = confirmation.safeParse(body);
  if (status !== 200 || !answer.success) {
    log(`confirmation refused or not understood (${status})`);
    throw new Unavailable();
  }
  const a = answer.data;
  const theirs = a.product === 'onusbits' && a.purchase === purchaseOf(customer) && a.customer === customer
    && a.sku === ITEM.sku && a.amount === ITEM.amount && a.currency === ITEM.currency;
  if (!theirs) {
    log('the answer is about another order');
    throw new Unavailable();
  }
  if (a.paid && a.payment && a.refunded < a.amount) return 'paid';
  return a.review ? 'review' : 'none';
}

// Each AI call asks, so an answer is kept for a moment: a refund ends the access within a minute.
const KEEP = { paid: 60_000, review: 8_000, none: 8_000 };
const known = new Map<string, { until: number; state: Promise<State> }>();

/** What OnusBuy says about this customer. Throws Unavailable when it can't be asked: never guess that someone paid. */
export function purchaseState(customer: string, fresh = false): Promise<State> {
  const now = Date.now();
  const old = known.get(customer);
  if (old && !fresh && old.until > now) return old.state;
  const entry = { until: now + 10_000, state: ask(customer) }; // people asking together share one question
  if (known.size > 5_000) known.clear();
  known.set(customer, entry);
  entry.state.then((state) => { entry.until = Date.now() + KEEP[state]; }, () => { if (known.get(customer) === entry) known.delete(customer); });
  return entry.state;
}

/** Opens the checkout, or says why not. Asking again gives the same open order, so nobody can pay twice by clicking twice. */
export async function openCheckout(customer: string): Promise<{ url: string } | { state: State | 'processing' }> {
  const before = await purchaseState(customer, true);
  if (before !== 'none') return { state: before };
  const { status, body } = await call('sessions', { purchase: purchaseOf(customer), customer, sku: ITEM.sku, channel: 'web' });
  if (status === 200) {
    const url = checkoutUrl.safeParse((body as { url?: unknown } | null)?.url);
    if (url.success) return { url: url.data };
  }
  // Paid a moment ago, or an earlier try may still turn out to be paid. Never open a second order.
  if (status === 409 || status === 410) {
    const after = await purchaseState(customer, true);
    return { state: after === 'none' ? 'processing' : after };
  }
  log(`checkout refused (${status})`);
  throw new Unavailable();
}
