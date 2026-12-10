// Demo data used when NEXT_PUBLIC_DATA_SOURCE=mock (or when the chain is unreachable).
// It mirrors what scripts/seed.sh writes to a local gnodev node, so screenshots
// and the live chain tell the same story.
import type { Endorsement, Profile, Project, Task } from "./types";

const DAY = 86400;
// Demo dates are relative to page load so "due in N days" stays true whenever the demo runs.
// Demo data only renders after the client loads it, so server and client never disagree.
export const NOW = Math.floor(Date.now() / 1000);

// Local test accounts: gnodev's public dev mnemonic at HD index 1..8 (index 0 is
// gnodev's own test1). scripts/seed.sh derives the same keys, so this demo and a
// seeded local chain show the same people. Never use these keys on a real network.
export const ADDR = {
  realmkit: "g1kcdd3n0d472g2p5l8svyg9t0wq6h5857nq992f",
  tidepool: "g1d598tyfatprdstalqutk62cnzpm3thvyy9mypg",
  gnopad: "g1w4qqmxdk59xsh3x5hnp2z78s4ymyva8pnenfem",
  openTask: "g14supzhx0v5sza947sdh4x74wnws9xvcfwdecef",
  ada: "g1apl4u79zhexrxcf4h48y5qlyjncskdlrxtz6vg",
  kofi: "g12g569s05c293zu2kxk0z426yylxmmthx8hcudd",
  mei: "g1dag2p05ax7s2dvmj77j0tgfez4duspdyeh48pv",
  newcomer: "g1u72w5pflnegza4akd2dpqmrmtf76xkp9q5gkkv",
};

export const projects: Project[] = [
  { id: 0, name: "Realmkit", description: "Developer toolkit for Gno realms: test helpers, a formatter and docs.", repoURL: "https://github.com/realmkit/realmkit", maintainer: ADDR.realmkit, createdAt: NOW - 40 * DAY },
  { id: 1, name: "Tidepool", description: "A concentrated-liquidity exchange written in Gno.", repoURL: "https://github.com/tidepool-gno/tidepool", maintainer: ADDR.tidepool, createdAt: NOW - 32 * DAY },
  { id: 2, name: "Gnopad", description: "A browser IDE for writing, testing and deploying realms.", repoURL: "https://github.com/gnopad/gnopad", maintainer: ADDR.gnopad, createdAt: NOW - 25 * DAY },
  { id: 3, name: "OpenTask", description: "This app. Open-source tasks with portable, on-chain contributor reputation.", repoURL: "https://github.com/Davidkirit/opentask", maintainer: ADDR.openTask, createdAt: NOW - 10 * DAY },
];

type Optional = "claimedAt" | "submittedAt" | "reviewedAt" | "contributor" | "workURL" | "feedback" | "overdue" | "endorsed";
type T = Omit<Task, Optional> & Partial<Pick<Task, Optional>>;
const task = (t: T): Task => {
  const full: Task = { contributor: "", workURL: "", feedback: "", claimedAt: 0, submittedAt: 0, reviewedAt: 0, overdue: false, endorsed: false, ...t };
  full.overdue = full.deadline > 0 && NOW > full.deadline && ["open", "claimed", "rejected"].includes(full.status);
  return full;
};

export const tasks: Task[] = [
  task({ id: 0, projectId: 0, title: "Add avl.Tree iterator examples to the docs", description: "The avl package has ReverseIterate and IterateByOffset but no runnable examples. Add three example realms and link them from the docs page.", skills: ["gno", "docs"], reward: "150 GNOT", deadline: NOW - 20 * DAY, status: "accepted", createdAt: NOW - 38 * DAY, contributor: ADDR.ada, claimedAt: NOW - 37 * DAY, submittedAt: NOW - 33 * DAY, reviewedAt: NOW - 32 * DAY, workURL: "https://github.com/realmkit/realmkit/pull/31", feedback: "Clear examples, merged as-is." }),
  task({ id: 1, projectId: 0, title: "Fix watch mode on nested packages", description: "Editing a file in a nested package does not trigger a reload when the realm imports it transitively. Reproduce, fix and add a test.", skills: ["go", "tooling"], reward: "400 GNOT", deadline: NOW - 15 * DAY, status: "accepted", createdAt: NOW - 36 * DAY, contributor: ADDR.kofi, claimedAt: NOW - 35 * DAY, submittedAt: NOW - 28 * DAY, reviewedAt: NOW - 27 * DAY, workURL: "https://github.com/realmkit/realmkit/pull/36", feedback: "Great root-cause write-up. Thank you." }),
  task({ id: 2, projectId: 1, title: "Gas benchmark for the swap router", description: "Write a benchmark suite comparing gas for single-hop and multi-hop swaps, and publish the numbers in the README.", skills: ["gno", "defi", "testing"], reward: "300 GNOT", deadline: NOW - 10 * DAY, status: "accepted", createdAt: NOW - 30 * DAY, contributor: ADDR.ada, claimedAt: NOW - 29 * DAY, submittedAt: NOW - 22 * DAY, reviewedAt: NOW - 21 * DAY, workURL: "https://github.com/tidepool-gno/tidepool/pull/12", feedback: "Exactly what we needed for the audit." }),
  task({ id: 3, projectId: 2, title: "Dark-mode syntax theme for the editor", description: "Ship a high-contrast dark theme for Gno syntax highlighting that passes WCAG AA.", skills: ["typescript", "css", "design"], reward: "200 GNOT", deadline: NOW - 8 * DAY, status: "accepted", createdAt: NOW - 24 * DAY, contributor: ADDR.mei, claimedAt: NOW - 23 * DAY, submittedAt: NOW - 18 * DAY, reviewedAt: NOW - 17 * DAY, workURL: "https://github.com/gnopad/gnopad/pull/88", feedback: "Beautiful and accessible." }),
  task({ id: 4, projectId: 1, title: "Document the fee-tier math", description: "Explain how fee tiers map to tick spacing, with worked examples.", skills: ["docs", "defi"], reward: "120 GNOT", deadline: NOW - 5 * DAY, status: "accepted", createdAt: NOW - 20 * DAY, contributor: ADDR.ada, claimedAt: NOW - 19 * DAY, submittedAt: NOW - 14 * DAY, reviewedAt: NOW - 13 * DAY, workURL: "https://github.com/tidepool-gno/tidepool/pull/17", feedback: "Very readable." }),
  task({ id: 5, projectId: 0, title: "Fuzz tests for the bech32 address parser", description: "Add go-fuzz style tests for address parsing and fix any crashes found.", skills: ["go", "testing", "security"], reward: "350 GNOT", deadline: NOW + 4 * DAY, status: "submitted", createdAt: NOW - 12 * DAY, contributor: ADDR.kofi, claimedAt: NOW - 11 * DAY, submittedAt: NOW - 2 * DAY, workURL: "https://github.com/realmkit/realmkit/pull/44" }),
  task({ id: 6, projectId: 2, title: "One-click deploy to a test network", description: "Add a Deploy button that signs an AddPackage with Adena and shows the resulting realm link.", skills: ["typescript", "react", "adena"], reward: "500 GNOT", deadline: NOW + 9 * DAY, status: "claimed", createdAt: NOW - 9 * DAY, contributor: ADDR.mei, claimedAt: NOW - 6 * DAY }),
  task({ id: 7, projectId: 1, title: "Position NFT metadata renderer", description: "Render an SVG for each liquidity position NFT showing range and fees.", skills: ["gno", "svg"], reward: "250 GNOT", deadline: NOW - 1 * DAY, status: "rejected", createdAt: NOW - 15 * DAY, contributor: ADDR.kofi, claimedAt: NOW - 14 * DAY, submittedAt: NOW - 4 * DAY, reviewedAt: NOW - 3 * DAY, workURL: "https://github.com/tidepool-gno/tidepool/pull/21", feedback: "Close! Range labels overflow on narrow positions. Please fix and resubmit." }),
  task({ id: 8, projectId: 3, title: "Embeddable reputation badge", description: "Serve an SVG shield at /badge/<address> showing the number of verified contributions.", skills: ["typescript", "svg"], reward: "100 GNOT", deadline: NOW + 14 * DAY, status: "open", createdAt: NOW - 3 * DAY }),
  task({ id: 9, projectId: 3, title: "Endorsement UI for maintainers", description: "Let maintainers write a short public endorsement after accepting work.", skills: ["react", "gno"], reward: "150 GNOT", deadline: NOW + 12 * DAY, status: "open", createdAt: NOW - 2 * DAY }),
  task({ id: 10, projectId: 0, title: "Translate the Getting Started guide to French", description: "Translate docs/getting-started into French and keep code samples intact.", skills: ["docs", "i18n"], reward: "80 GNOT", deadline: NOW + 20 * DAY, status: "open", createdAt: NOW - 1 * DAY }),
  task({ id: 11, projectId: 2, title: "Realm test runner panel", description: "Run gno test in the browser and show pass/fail per test with output.", skills: ["typescript", "wasm", "go"], reward: "450 GNOT", deadline: NOW + 18 * DAY, status: "open", createdAt: NOW - 1 * DAY }),
];

const endorsements: Endorsement[] = [
  { taskId: 0, from: ADDR.realmkit, note: "Ada writes docs people actually read. Would hire again.", createdAt: NOW - 32 * DAY },
  { taskId: 2, from: ADDR.tidepool, note: "Rigorous benchmarks, careful methodology.", createdAt: NOW - 21 * DAY },
  { taskId: 1, from: ADDR.realmkit, note: "Kofi found a bug three of us missed.", createdAt: NOW - 27 * DAY },
  { taskId: 3, from: ADDR.gnopad, note: "Strong eye for accessibility.", createdAt: NOW - 17 * DAY },
];

// Derive profiles from tasks the same way the realm does.
export function buildProfiles(ts: Task[], es: Endorsement[]): Record<string, Profile> {
  const out: Record<string, Profile> = {};
  const get = (a: string) =>
    (out[a] ??= { address: a, accepted: 0, submissions: 0, rejected: 0, activeClaims: 0, projects: [], skills: {}, acceptedTasks: [], endorsements: [] });
  for (const t of [...ts].sort((a, b) => a.reviewedAt - b.reviewedAt)) {
    if (!t.contributor) continue;
    const p = get(t.contributor);
    if (t.status !== "accepted") p.activeClaims++;
    if (t.submittedAt === 0) continue;
    p.submissions++;
    if (t.status === "rejected") p.rejected++;
    if (t.status !== "accepted") continue;
    p.accepted++;
    p.acceptedTasks.push(t.id);
    if (!p.projects.includes(t.projectId)) p.projects.push(t.projectId);
    for (const s of t.skills) p.skills[s] = (p.skills[s] ?? 0) + 1;
  }
  for (const e of es) {
    const t = ts[e.taskId];
    if (!t?.contributor) continue;
    t.endorsed = true;
    get(t.contributor).endorsements.push(e);
  }
  return out;
}

export const profiles = buildProfiles(tasks, endorsements);
