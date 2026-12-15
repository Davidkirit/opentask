"use client";

import { usePathname, useRouter } from "next/navigation";
import { config, liveReady } from "@/lib/config";
import { setMode } from "@/lib/mode";
import { useOpenTask } from "@/lib/store";

/** Live testnet or demo. Hidden until there is a realm to be live on. */
export function ModeSwitch({ className = "" }: { className?: string }) {
  const { demo, tx } = useOpenTask();
  const path = usePathname();
  const router = useRouter();
  if (!liveReady) return null;
  const pick = (m: "live" | "demo") => {
    if ((m === "demo") === demo) return;
    setMode(m);
    // Record 3 in the demo is not record 3 on the network, so a detail page goes back to its list.
    const list = { opportunities: "/discover", projects: "/projects", u: "/talent", c: "/talent" }[path.split("/")[1]];
    if (list && path !== list) router.push(list);
  };
  return (
    <div role="group" aria-label="Which data to use" data-at={demo ? 1 : 0} className={`switch rounded-md border border-rule-2 bg-paper-3 p-1 ${className}`}>
      {(["live", "demo"] as const).map((m) => {
        const on = (m === "demo") === demo;
        return (
          <button
            key={m} aria-pressed={on} disabled={tx.phase === "pending"} onClick={() => pick(m)}
            title={m === "live" ? `Real transactions on ${config.chainName}` : "Sample data, no wallet needed"}
            className={`h-9 rounded-sm px-3.5 text-sm font-medium transition-colors ${on ? "text-accent-ink" : "text-muted hover:text-ink"}`}
          >
            {m === "live" ? "Live" : "Demo"}
          </button>
        );
      })}
    </div>
  );
}
