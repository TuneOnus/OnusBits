import { type RequestHandler, type Response, Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { person } from '../accounts/routes';
import { sql } from '../db';
import { ITEM, openCheckout, purchaseState, selling, Unavailable } from './onusbuy';

export const purchase = Router();
purchase.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

// The customer is always the person whose session it is, never something the request says.
// The time of joining is in the name, so that a rebuilt database can't give an old purchase to a new person.
const withCustomer: RequestHandler = (req, res, next) => {
  (async () => {
    const me = await person(req);
    const [row] = me ? await sql`SELECT 'u' || id || '-' || floor(extract(epoch FROM created_at) * 1000)::bigint AS customer FROM users WHERE id = ${me.id}` : [];
    res.locals.customer = row?.customer;
    next();
  })().catch(next);
};
const failed = (res: Response, next: (e: unknown) => void) => (e: unknown) =>
  e instanceof Unavailable ? void res.status(503).json({ error: "The payment service can't be reached just now. Try again in a minute." }) : next(e);

/** { offer, state }. No offer: nothing is sold here. The state is null for someone who isn't signed in. */
purchase.get('/', withCustomer, (_req, res, next) => {
  const { customer } = res.locals;
  if (!selling() || !customer) return void res.json({ offer: selling() ? ITEM : null, state: null });
  purchaseState(customer).then((state) => res.json({ offer: ITEM, state })).catch(failed(res, next));
});

const perPerson = rateLimit({
  windowMs: 900_000, limit: 15, keyGenerator: (_req, res) => String(res.locals.customer),
  message: { error: 'Too many tries. Wait 15 minutes.' },
});
const known: RequestHandler = (_req, res, next) => {
  if (!selling()) return void res.status(404).json({ error: 'Nothing is sold here.' });
  if (!res.locals.customer) return void res.status(401).json({ error: 'Sign in first.' });
  next();
};

/** { url } of the checkout, or { state } when there is nothing to pay. */
purchase.post('/', withCustomer, known, perPerson, (_req, res, next) => {
  openCheckout(res.locals.customer).then((answer) => res.json(answer)).catch(failed(res, next));
});
