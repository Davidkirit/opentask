// The demo world: lib/demo-story.json replayed through the same rules as the
// realm (lib/rules.ts). scripts/seed.mjs replays the same story on a local
// chain, so the demo and a seeded chain show the same people and records.
//
// The accounts are gnodev's public dev mnemonic at HD index 1..8 (index 0 is
// gnodev's own test1). Never use these keys on a real network.
import story from "./demo-story.json";
import { applyCall, derive, type RealmFunc, type World } from "./rules";

const DAY = 86400;

// Demo dates are relative to page load so "due in N days" stays true whenever the demo runs.
// Demo data only renders after the client loads it, so server and client never disagree.
export const NOW = Math.floor(Date.now() / 1000);

export const ADDR = story.accounts as Record<keyof typeof story.accounts, string>;

export type StoryStep = { at: number; as: string; fn: string; args: string[] };

// Resolves "@days:N" and "@addr:name" tokens in a story argument.
export function resolveArg(arg: string, now: number, accounts: Record<string, string>): string {
  if (arg.startsWith("@days:")) return String(now + Number(arg.slice(6)) * DAY);
  if (arg.startsWith("@addr:")) return accounts[arg.slice(6)];
  return arg;
}

export function world(): World {
  const w: World = { projects: [], tasks: [], contributions: [], profiles: {}, clock: NOW };
  (story.steps as StoryStep[]).forEach((s, i) => {
    w.clock = NOW + s.at * DAY + i; // + i keeps same-day steps in order
    const caller = (ADDR as Record<string, string>)[s.as];
    applyCall(w, caller, s.fn as RealmFunc, s.args.map((a) => resolveArg(a, NOW, ADDR)));
  });
  w.clock = NOW;
  return derive(w, NOW);
}
