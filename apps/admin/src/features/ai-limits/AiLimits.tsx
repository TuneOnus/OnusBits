"use client";
import { useState } from "react";
import { ApiError } from "@/shared/api";
import { ConfirmDialog, day, LoadState, Notice, PageHeader, Problem, Stats, Table } from "@/shared/ui";
import { useLoad } from "@/shared/useLoad";
import { aiOff, dayLimit, type Limits, readLimit, readLimits, saveLimits } from "./service";

export function AiLimits() {
  const limits = useLoad(readLimits);
  const [notice, setNotice] = useState("");
  const l = limits.data;
  const most = l && dayLimit(l);
  return (
    <>
      <PageHeader title="AI usage & limits" note="A day starts at 5:30 AM India time. One interview is many calls: one for each answer, and one for the report.">
        <button type="button" className="button" disabled={limits.busy} onClick={() => void limits.reload()}>Refresh</button>
      </PageHeader>
      <Notice>{notice}</Notice>
      <LoadState of={limits} what="AI usage" />
      {l && (
        <>
          <Stats label="AI usage" items={[
            { name: "Calls today", value: l.usedToday },
            { name: "Daily limit", value: most, hint: l.callsPerDay !== null ? "Set here" : most === null ? "The app's own. Not known until its first AI call" : "The app's own setting" },
            { name: "Limit for one person", value: l.callsPerPerson ?? "None" },
          ]} />
          {typeof most === "number" && most > 0 && <p><progress aria-label="Calls used today" value={Math.min(l.usedToday, most)} max={most} /> <span className="muted">{Math.max(0, most - l.usedToday)} left today</span></p>}
          {aiOff(l) && <p className="notice">The AI is off: a limit is 0.</p>}
          <Table label="AI calls by day" empty="No AI calls in the last week." rows={[...l.days].reverse().map((d) => ({ id: d.day, cells: [{ name: "Day", value: day(d.day) }, { name: "AI calls", value: d.calls }] }))} />
          {l.usedToday > 0 && (
            <Table label="AI calls today by person" empty="Nobody used the AI today."
              rows={[
                ...l.people.map((p) => ({ id: String(p.id), cells: [{ name: "Who, today", value: <strong>{p.username}</strong> }, { name: "AI calls", value: p.calls }] })),
                ...(l.guests.calls ? [{ id: "guests", cells: [{ name: "Who, today", value: `Without an account, from ${l.guests.addresses} ${l.guests.addresses === 1 ? "address" : "addresses"}` }, { name: "AI calls", value: l.guests.calls }] }] : []),
              ]} />
          )}
          <Form key={l.version} limits={l} busy={limits.busy} onSaved={(message) => { setNotice(message); void limits.reload(); }} />
        </>
      )}
    </>
  );
}

const shown = (n: number | null) => (n === null ? "" : String(n));
const WRONG = "A whole number from 0 to 1,000,000, or empty.";

function Form({ limits, busy: loading, onSaved }: { limits: Limits; busy: boolean; onSaved: (message: string) => void }) {
  const [day, setDay] = useState(shown(limits.callsPerDay));
  const [person, setPerson] = useState(shown(limits.callsPerPerson));
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const callsPerDay = readLimit(day), callsPerPerson = readLimit(person);
  const valid = callsPerDay !== undefined && callsPerPerson !== undefined;
  const changed = callsPerDay !== limits.callsPerDay || callsPerPerson !== limits.callsPerPerson;

  async function save() {
    if (!valid || busy) return;
    setBusy(true);
    try {
      await saveLimits(limits.version, { callsPerDay, callsPerPerson });
      onSaved("Limits saved. They count from the next AI call.");
    } catch (e) {
      setError(e as Error);
    }
    setBusy(false);
    setAsk(false);
  }
  const field = (title: string, hint: string, text: string, set: (v: string) => void, ok: boolean) => (
    <label className="field">
      <span>{title}</span>
      <input inputMode="numeric" value={text} aria-invalid={!ok || undefined} onChange={(e) => { set(e.target.value); setError(null); }} />
      <small className={ok ? "muted" : "wrong"}>{ok ? hint : WRONG}</small>
    </label>
  );
  return (
    <form className="card form narrow" noValidate onSubmit={(e) => { e.preventDefault(); setError(null); if (valid && changed) setAsk(true); }}>
      <h2>Change the limits</h2>
      {field("Calls a day, for the whole app", "Empty: the app's own setting. 0 turns the AI off.", day, setDay, callsPerDay !== undefined)}
      {field("Calls a day, for one person", "Empty: no limit for one person. 0 turns the AI off. Without an account, people on one connection share a count.", person, setPerson, callsPerPerson !== undefined)}
      <Problem error={error}>
        {error instanceof ApiError && error.status === 409 && <button type="button" className="button" disabled={loading} onClick={() => onSaved("These are the latest limits.")}>Show the latest limits</button>}
      </Problem>
      <div><button className="button main" disabled={!valid || !changed || busy}>Save limits</button></div>
      <ConfirmDialog
        open={ask} busy={busy} danger={valid && aiOff({ callsPerDay, callsPerPerson })} title={valid && aiOff({ callsPerDay, callsPerPerson }) ? "Turn the AI off?" : "Change the limits?"} confirmLabel="Save limits"
        message={
          <>
            <p>Whole app: {callsPerDay ?? "the app's own setting"}. One person: {callsPerPerson ?? "no limit"}.</p>
            <p>It counts for everyone from the next AI call.</p>
          </>
        }
        onCancel={() => setAsk(false)} onConfirm={() => void save()}
      />
    </form>
  );
}
