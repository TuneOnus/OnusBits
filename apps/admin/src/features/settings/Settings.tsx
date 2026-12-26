"use client";
import { brand } from "@/config/brand";
import { currentTarget } from "@/config/target";
import { api, ApiError, core, serverReady, type Staff } from "@/shared/api";
import { PageHeader } from "@/shared/ui";
import { type Loaded, useLoad } from "@/shared/useLoad";

/** One real request, and how long it took. */
const timed = async <T,>(ask: () => Promise<T>) => {
  const from = performance.now();
  const answer = await ask();
  return { answer, ms: Math.round(performance.now() - from) };
};

function Health({ name, what, of }: { name: string; what: string; of: Loaded<{ ms: number }> }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd role="status">
        {of.busy ? "Checking…" : of.error ? <span className="wrong">Problem: {of.error.message}</span> : <span className="good">Working, {of.data!.ms} ms</span>}
        <small className="muted">{what}</small>
      </dd>
    </div>
  );
}

/** What this admin is connected to, and as whom. Nothing is changed here. */
export function Settings() {
  const target = currentTarget()!;
  const staff = useLoad(() => timed(async () => (await core<{ user: Staff }>("/auth/me")).user));
  const server = useLoad(() => timed(() => api("/ai-limits")));
  const setup = useLoad(() => timed(async () => {
    if (!(await serverReady())) throw new ApiError("Not ready. Its database may need the setup of this version (services/api/README.md).", 503);
  }));
  const me = staff.data?.answer;
  const grant = me?.products?.onusbits;
  return (
    <>
      <PageHeader title="Settings" note="What this admin is connected to. These are set when it is built, so they can't be changed here.">
        <button type="button" className="button" disabled={staff.busy || server.busy || setup.busy} onClick={() => [staff, server, setup].forEach((x) => void x.reload())}>Check again</button>
      </PageHeader>
      <section className="card">
        <h2>Connections</h2>
        <dl className="facts">
          <Health name="TuneOnus sign-in" what="Asked who you are" of={staff} />
          <Health name="OnusBits API and database" what="Read the AI limits, which needs the API, its database and the staff check" of={server} />
          <Health name="Database setup" what="Asked the server’s own readiness check" of={setup} />
        </dl>
      </section>
      <section className="card">
        <h2>Your account</h2>
        {me ? (
          <dl className="facts">
            <div><dt>Name</dt><dd>{me.name}</dd></div>
            <div><dt>Role</dt><dd>{me.role}</dd></div>
            <div><dt>OnusBits permission</dt><dd>{me.role === "superadmin" ? "Not needed: a superadmin may open every product" : grant ?? "None"}</dd></div>
            <div><dt>Two-step sign-in</dt><dd>{me.twoFactor === undefined ? "Not reported" : me.twoFactor ? "On" : "Off"}</dd></div>
          </dl>
        ) : <p className="muted">{staff.busy ? "Loading…" : "Not available. See Connections."}</p>}
        <p className="muted">Passwords, two-step sign-in and staff permissions are managed in {brand.parent} Central Admin.</p>
      </section>
      <section className="card">
        <h2>Environment</h2>
        <dl className="facts">
          <div><dt>Server</dt><dd>{target.env}</dd></div>
          <div><dt>This admin</dt><dd>{target.origin}</dd></div>
          <div><dt>Sign-in server</dt><dd>{target.core}</dd></div>
          <div><dt>OnusBits API</dt><dd>{target.api}</dd></div>
        </dl>
      </section>
      <section className="card"><h2>Support</h2><p>Write to <a href={`mailto:${brand.support}`}>{brand.support}</a>.</p></section>
    </>
  );
}
