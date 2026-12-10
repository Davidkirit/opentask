#!/usr/bin/env node
// Replays web/lib/demo-story.json against a running chain, so a seeded node
// shows the same people, opportunities and records as the website's demo.
// Run through scripts/seed.sh, which imports the dev keys first.
//
// The demo fakes past block times; a chain can't. Every step runs "now", and a
// deadline in the past is pushed 30 days ahead (the realm refuses past deadlines),
// so dates differ from the demo while statuses and records match.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const story = JSON.parse(readFileSync(new URL("../web/lib/demo-story.json", import.meta.url), "utf8"));
const { REALM, REMOTE, CHAIN_ID, KEY_HOME } = process.env;
if (!REALM || !REMOTE || !CHAIN_ID || !KEY_HOME) throw new Error("run through scripts/seed.sh");

const now = Math.floor(Date.now() / 1000);
const DAY = 86400;
const resolve = (a) => {
  if (a.startsWith("@days:")) {
    const n = Number(a.slice(6));
    return String(now + (n > 0 ? n : 30) * DAY);
  }
  if (a.startsWith("@addr:")) return story.accounts[a.slice(6)];
  return a;
};

for (const [i, s] of story.steps.entries()) {
  const args = s.args.map(resolve);
  process.stdout.write(`  ${String(i + 1).padStart(2)} ${s.as.padEnd(9)} ${s.fn}\n`);
  try {
    execFileSync(
      "gnokey",
      ["maketx", "call", "-pkgpath", REALM, "-func", s.fn, ...args.flatMap((a) => ["-args", a]),
        "-gas-fee", "1000000ugnot", "-gas-wanted", "50000000", "-broadcast", "-chainid", CHAIN_ID, "-remote", REMOTE,
        "-insecure-password-stdin", "-home", KEY_HOME, "-quiet", s.as],
      { input: "\n", stdio: ["pipe", "ignore", "pipe"] },
    );
  } catch (e) {
    console.error(`step ${i + 1} (${s.as} ${s.fn}) failed:\n${e.stderr?.toString() ?? e}`);
    process.exit(1);
  }
}
console.log(`Seeded ${story.steps.length} transactions.`);
