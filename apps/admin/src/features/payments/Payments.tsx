"use client";
import { currentTarget } from "@/config/target";
import { ApiError, core } from "@/shared/api";
import { LoadState, PageHeader, Stats } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";

type Row = { product: string; orders: number; captured: number; requests: number; unresolved: number; refunded: number };
type Summary = { on: false; why: string } | { on: true; row: Row | null };

/** OnusBuy's own summary for this product. A server without OnusBuy has no such address. */
async function readSummary(): Promise<Summary> {
  try {
    const { data } = await core<{ data: Row[] }>("/admin/commerce");
    return { on: true, row: data.find((r) => r.product === "onusbits") ?? null };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return { on: false, why: "OnusBuy is not switched on for this server, so there are no orders to show." };
    if (e instanceof ApiError && e.status === 403) return { on: false, why: "Only a TuneOnus superadmin may see OnusBuy orders." };
    throw e;
  }
}
const rupees = (paise: number) => (paise / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });

/** Read only. OnusBuy keeps the prices, orders, payments and refunds for every TuneOnus product. */
export function Payments() {
  const summary = useLoad(readSummary);
  const s = summary.data;
  const link = currentTarget()?.payments;
  return (
    <>
      <PageHeader title="Payments" note="Read only. OnusBuy, TuneOnus's shared checkout, keeps the orders, payments and refunds.">
        {link && <a className="button" href={link} target="_blank" rel="noreferrer">Open OnusBuy in Central Admin ↗</a>}
      </PageHeader>
      <LoadState of={summary} what="OnusBuy" />
      {s && !s.on && <section className="card"><h2>Not available here</h2><p>{s.why}</p></section>}
      {s?.on && !s.row && <p className="card">OnusBuy has no OnusBits orders on this server.</p>}
      {s?.on && s.row && (
        <Stats label="OnusBits orders in OnusBuy" items={[
          { name: "Orders", value: s.row.orders }, { name: "Paid", value: s.row.captured }, { name: "Refund requests", value: s.row.requests },
          { name: "To look into", value: s.row.unresolved }, { name: "Refunded", value: rupees(s.row.refunded) },
        ]} />
      )}
      <section className="card">
        <h2>What can’t be done here</h2>
        <p>Switching selling on, changing a price and making a refund. The OnusBits API gives staff no list of orders either, and no way to see who has paid.</p>
      </section>
    </>
  );
}
