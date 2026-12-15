"use client";

import { useEffect } from "react";
import { useOpenTask } from "@/lib/store";
import { Tick } from "./ui";

export function TxToast() {
  const { tx, clearTx, demo } = useOpenTask();
  useEffect(() => {
    if (tx.phase !== "done") return;
    const t = setTimeout(clearTx, 6000);
    return () => clearTimeout(t);
  }, [tx, clearTx]);
  if (tx.phase === "idle") return null;

  return (
    <div role="status" aria-live="polite" className="toast fixed bottom-5 left-5 right-5 z-50 flex items-start gap-4 rounded-lg p-5 sm:right-auto sm:w-[26rem]" data-phase={tx.phase}>
      <span className="toast-mark" data-ok={tx.phase === "done" || undefined} aria-hidden>
        {tx.phase === "pending" && <span className="toast-wait" />}
        {tx.phase === "done" && <Tick />}
        {tx.phase === "error" && "!"}
      </span>
      <div key={tx.phase} className="swap-in min-w-0 flex-1">
        <p className="font-medium">
          {tx.phase === "pending" && (demo ? `${tx.label}…` : `${tx.label}: confirm in Adena…`)}
          {tx.phase === "done" && `${tx.label}: recorded on ${demo ? "the demo chain" : "Gno.land"}`}
          {tx.phase === "error" && `${tx.label} failed`}
        </p>
        {tx.phase === "done" && <p className="measured mt-1 truncate text-sm">block {tx.result.height}, {tx.result.hash.slice(0, 16)}</p>}
        {tx.phase === "error" && <p className="mt-1">{tx.message}</p>}
      </div>
      {tx.phase !== "pending" && <button className="-m-2 size-11 shrink-0" onClick={clearTx} aria-label="Dismiss">✕</button>}
    </div>
  );
}
