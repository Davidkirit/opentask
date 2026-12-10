"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { adena, backend, explain, type RealmFunc, type Snapshot, type TxResult } from "./backend";
import { config } from "./config";
import { ADDR } from "./mock";
import type { Profile } from "./types";

export type TxState =
  | { phase: "idle" }
  | { phase: "pending"; label: string }
  | { phase: "done"; label: string; result: TxResult }
  | { phase: "error"; label: string; message: string };

// Demo identities a visitor can switch between when no chain is connected.
export const DEMO_WALLETS = [
  { address: ADDR.ada, label: "Ada (contributor)" },
  { address: ADDR.kofi, label: "Kofi (contributor)" },
  { address: ADDR.realmkit, label: "Realmkit maintainer" },
  { address: ADDR.openTask, label: "OpenTask maintainer" },
  { address: ADDR.newcomer, label: "A newcomer" },
];

interface Store {
  data: Snapshot | null;
  error: string | null;
  account: string | null;
  connecting: boolean;
  tx: TxState;
  connect(demoAddress?: string): Promise<void>;
  disconnect(): void;
  act(label: string, fn: RealmFunc, args: string[]): Promise<boolean>;
  clearTx(): void;
  profile(addr: string): Profile;
  reload(): Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function emptyProfile(address: string): Profile {
  return { address, accepted: 0, submissions: 0, rejected: 0, activeClaims: 0, projects: [], skills: {}, acceptedTasks: [], endorsements: [] };
}

export function OpenTaskProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Snapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [tx, setTx] = useState<TxState>({ phase: "idle" });

  const reload = useCallback(async () => {
    try {
      setData(await backend().load());
      setError(null);
    } catch (e) {
      setError(explain(e));
    }
  }, []);

  useEffect(() => {
    let live = true;
    backend()
      .load()
      .then((d) => {
        if (!live) return;
        setData(d);
        const saved = window.localStorage.getItem("opentask:account");
        if (saved && config.source === "mock") setAccount(saved);
      })
      .catch((e) => live && setError(explain(e)));
    return () => {
      live = false;
    };
  }, []);

  const connect = useCallback(async (demoAddress?: string) => {
    if (config.source === "mock") {
      const a = demoAddress ?? DEMO_WALLETS[0].address;
      setAccount(a);
      window.localStorage.setItem("opentask:account", a);
      return;
    }
    const w = adena();
    if (!w) {
      window.open("https://adena.app", "_blank", "noopener");
      return;
    }
    setConnecting(true);
    try {
      await w.AddEstablish("OpenTask");
      let acct = await w.GetAccount();
      if (acct.data?.chainId !== config.chainId) {
        // Switch to OpenTask's network, adding it to Adena first if Adena doesn't know it.
        if ((await w.SwitchNetwork(config.chainId)).code !== 0) {
          await w.AddNetwork({ chainId: config.chainId, rpcUrl: config.rpc, chainName: config.chainName });
          await w.SwitchNetwork(config.chainId);
        }
        acct = await w.GetAccount();
      }
      if (acct.code !== 0 || !acct.data?.address) throw new Error(acct.message || "Could not read your Adena account");
      // Never hold an account that would sign for another network.
      if (acct.data.chainId !== config.chainId)
        throw new Error(`Switch Adena to the ${config.chainName} network (${config.chainId}) and connect again.`);
      setAccount(acct.data.address);
    } catch (e) {
      setTx({ phase: "error", label: "Connect wallet", message: explain(e) });
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setAccount(null);
    window.localStorage.removeItem("opentask:account");
  }, []);

  const act = useCallback(
    async (label: string, fn: RealmFunc, args: string[]) => {
      if (!account) return false;
      setTx({ phase: "pending", label });
      try {
        const result = await backend().call(account, fn, args);
        setTx({ phase: "done", label, result });
        await reload();
        return true;
      } catch (e) {
        setTx({ phase: "error", label, message: explain(e) });
        return false;
      }
    },
    [account, reload],
  );

  const value = useMemo<Store>(
    () => ({
      data, error, account, connecting, tx, connect, disconnect, act, reload,
      clearTx: () => setTx({ phase: "idle" }),
      profile: (addr) => data?.profiles[addr] ?? emptyProfile(addr),
    }),
    [data, error, account, connecting, tx, connect, disconnect, act, reload],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useOpenTask(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useOpenTask outside OpenTaskProvider");
  return s;
}
