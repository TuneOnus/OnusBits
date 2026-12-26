"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { currentTarget } from "@/config/target";
import * as client from "@/shared/api";

type State =
  | { is: "checking" }
  /** Core could not be asked, so nobody knows yet. */
  | { is: "unreachable"; why: string }
  | { is: "out"; notice?: string }
  /** `expired`: the page stays where it is, covered, until the same person signs in again. */
  | { is: "in" | "expired"; user: client.Staff };

type Session = {
  state: State;
  signIn: (email: string, password: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  check: () => Promise<void>;
};
const Context = createContext<Session | null>(null);

const STILL_OPEN =
  "You are signed out here, but the TuneOnus server did not answer, so your session may still be open there. Open this page again to finish signing out.";

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>({ is: "checking" });

  const check = useCallback(async () => {
    setState({ is: "checking" });
    if (!currentTarget()) return setState({ is: "unreachable", why: "This address is not set up for the OnusBits admin. Nobody can sign in here." });
    try {
      const { user, stillOpen } = await client.restore();
      setState(user ? { is: "in", user } : { is: "out", notice: stillOpen && STILL_OPEN });
    } catch (e) {
      setState({ is: "unreachable", why: (e as Error).message });
    }
  }, []);

  useEffect(() => {
    client.whenExpired(() => setState((s) => (s.is === "in" ? { is: "expired", user: s.user } : s)));
    const stop = client.whenLeftElsewhere(() => setState({ is: "out", notice: "You signed out in another tab." }));
    void check();
    return stop;
  }, [check]);

  const signIn = useCallback(async (email: string, password: string, code: string) => {
    setState({ is: "in", user: await client.signIn(email, password, code) });
  }, []);
  const signOut = useCallback(async () => {
    setState({ is: "checking" }); // takes every screen and its data away before the server is asked
    setState({ is: "out", notice: (await client.signOut()) ? "You are signed out." : STILL_OPEN });
  }, []);

  const value = useMemo(() => ({ state, signIn, signOut, check }), [state, signIn, signOut, check]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSession() {
  const session = useContext(Context);
  if (!session) throw new Error("useSession needs SessionProvider");
  return session;
}
