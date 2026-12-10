"use client";

import { useEffect } from "react";
import { config } from "@/lib/config";
import { useOpenTask } from "@/lib/store";

export function TxToast() {
  const { tx, clearTx } = useOpenTask();
  useEffect(() => {
    if (tx.phase !== "done") return;
    const t = setTimeout(clearTx, 6000);
    return () => clearTimeout(t);
  }, [tx, clearTx]);
  if (tx.phase === "idle") return null;

  const tone =
    tx.phase === "pending" ? "border-st-claimed/50" : tx.phase === "done" ? "border-st-accepted/50" : "border-st-rejected/50";
  return (
    <div role="status" aria-live="polite" className={`card fixed bottom-5 right-5 left-5 z-50 flex items-start gap-3 border-l-4 p-4 shadow-2xl shadow-black/60 sm:left-auto sm:w-96 ${tone}`}>
      <div className="flex-1 text-sm">
        <p className="font-medium">
          {tx.phase === "pending" && (config.source === "mock" ? `${tx.label}…` : `${tx.label}: confirm in Adena…`)}
          {tx.phase === "done" && `${tx.label}: recorded on ${config.source === "mock" ? "the demo chain" : "Gno.land"}`}
          {tx.phase === "error" && `${tx.label} failed`}
        </p>
        {tx.phase === "done" && (
          <p className="mt-1 font-mono text-xs text-muted">
            block {tx.result.height} · {tx.result.hash.slice(0, 16)}
          </p>
        )}
        {tx.phase === "error" && <p className="mt-1 text-muted">{tx.message}</p>}
      </div>
      {tx.phase !== "pending" && (
        <button className="text-muted hover:text-ink" onClick={clearTx} aria-label="Dismiss">
          ✕
        </button>
      )}
    </div>
  );
}
