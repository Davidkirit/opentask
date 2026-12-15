// Live or demo, chosen by the visitor. Live reads and writes the realm on the configured network;
// demo runs in the browser. Live is the default as soon as a realm path is configured.
import { liveReady } from "./config";

export type Mode = "live" | "demo";

const KEY = "opentask:mode";
const fallback: Mode = liveReady ? "live" : "demo";
const listeners = new Set<() => void>();
let current: Mode | undefined;

const valid = (m: string | null): m is Mode => m === "demo" || (m === "live" && liveReady);

export function getMode(): Mode {
  if (typeof window === "undefined") return fallback;
  if (!current) {
    // A link ending in ?mode=demo opens the demo for whoever it is sent to.
    const asked = new URLSearchParams(window.location.search).get("mode");
    const saved = window.localStorage.getItem(KEY);
    current = valid(asked) ? asked : valid(saved) ? saved : fallback;
    if (valid(asked)) window.localStorage.setItem(KEY, asked);
  }
  return current;
}

export const serverMode = () => fallback;

export function setMode(m: Mode) {
  if (!valid(m)) return;
  current = m;
  window.localStorage.setItem(KEY, m);
  listeners.forEach((l) => l());
}

export function onMode(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
