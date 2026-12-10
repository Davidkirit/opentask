// Two back ends behind one interface: the live realm (RPC + Adena) and an
// in-memory demo that applies the same rules as gno/r/opentask/opentask.gno.
import { config } from "./config";
import * as demo from "./mock";
import type { Endorsement, Profile, Project, Task } from "./types";

export interface Snapshot {
  projects: Project[];
  tasks: Task[];
  profiles: Record<string, Profile>;
}

export type RealmFunc = "CreateProject" | "PublishTask" | "ClaimTask" | "ReleaseTask" | "SubmitWork" | "Review" | "Endorse";

export interface TxResult {
  hash: string;
  height: string;
}

export interface Backend {
  kind: "mock" | "chain";
  load(): Promise<Snapshot>;
  call(caller: string, fn: RealmFunc, args: string[]): Promise<TxResult>;
}

/* ---------------- chain ---------------- */

function b64(s: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(s)));
}

function unb64(s: string): string {
  return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
}

async function abciQuery(path: string, data: string): Promise<string> {
  const res = await fetch(config.rpc, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "abci_query", params: { path, data: b64(data) } }),
  });
  if (!res.ok) throw new Error(`RPC ${res.status}`);
  const body = await res.json();
  if (body.error) throw new Error(body.error.message ?? "RPC error");
  const base = body.result?.response?.ResponseBase;
  if (base?.Error) throw new Error(base.Log || "query failed");
  return unb64(base?.Data ?? "");
}

// Calls a realm getter that returns a JSON string and parses that string.
export async function qeval<T>(expr: string): Promise<T> {
  const raw = await abciQuery("vm/qeval_json", `${config.realm}.${expr}`);
  // Nodes reply {"results":[TypedValue…]}; the docs show a bare [TypedValue…]. Accept both.
  type Typed = { V?: { value?: string } };
  const parsed = JSON.parse(raw) as Typed[] | { results?: Typed[] };
  const typed = Array.isArray(parsed) ? parsed : (parsed.results ?? []);
  const value = typed[0]?.V?.value;
  if (value === undefined) throw new Error(`unexpected qeval_json reply: ${raw.slice(0, 120)}`);
  return JSON.parse(value) as T;
}

type AdenaReply<T = unknown> = { code: number; status: string; type: string; message: string; data: T };
type Adena = {
  AddEstablish(name: string): Promise<AdenaReply>;
  GetAccount(): Promise<AdenaReply<{ address: string; chainId: string; status: string }>>;
  AddNetwork(n: { chainId: string; rpcUrl: string; chainName: string }): Promise<AdenaReply>;
  SwitchNetwork(chainId: string): Promise<AdenaReply>;
  DoContract(tx: { messages: { type: string; value: unknown }[]; memo?: string }): Promise<AdenaReply<{ hash: string; height: string; deliverTx?: { ResponseBase?: { Log?: string; Error?: unknown } } }>>;
};

export function adena(): Adena | undefined {
  return typeof window === "undefined" ? undefined : (window as unknown as { adena?: Adena }).adena;
}

const chainBackend: Backend = {
  kind: "chain",
  async load() {
    const [projects, tasks, contributors] = await Promise.all([
      qeval<Project[]>("GetProjects()"),
      qeval<Task[]>(`GetTasks("", -1)`),
      qeval<Profile[]>("GetContributors()"),
    ]);
    return { projects, tasks, profiles: Object.fromEntries(contributors.map((p) => [p.address, p])) };
  },
  async call(caller, fn, args) {
    const w = adena();
    if (!w) throw new Error("Adena wallet not found");
    const r = await w.DoContract({
      messages: [{ type: "/vm.m_call", value: { caller, send: "", pkg_path: config.realm, func: fn, args } }],
    });
    if (r.code !== 0) throw new Error(r.data?.deliverTx?.ResponseBase?.Log || r.message || "Transaction failed");
    return { hash: r.data.hash, height: r.data.height };
  },
};

/* ---------------- demo ---------------- */

const MAX_ACTIVE_CLAIMS = 3;

const DEMO_KEY = "opentask:demo-state:v1";

type DemoState = Snapshot & { clock: number; height: number; savedAt?: number };

function freshDemo(): DemoState {
  return structuredClone({ projects: demo.projects, tasks: demo.tasks, profiles: demo.profiles, clock: demo.NOW, height: 48210 });
}

// Demo actions survive a reload, so a walkthrough can move between pages and tabs.
function loadDemo(): DemoState {
  if (typeof window === "undefined") return freshDemo();
  try {
    const raw = window.localStorage.getItem(DEMO_KEY);
    const saved = raw ? (JSON.parse(raw) as DemoState) : null;
    // Saved dates are absolute; after a couple of days start fresh so deadlines stay sensible.
    if (saved && Date.now() - (saved.savedAt ?? 0) < 2 * 86400e3) return saved;
  } catch {}
  return freshDemo();
}

export function resetDemo() {
  window.localStorage.removeItem(DEMO_KEY);
  instance = undefined;
}

function createDemo(): Backend {
  const st = loadDemo();
  const { projects, tasks, profiles } = st;

  const prof = (a: string) =>
    (profiles[a] ??= { address: a, accepted: 0, submissions: 0, rejected: 0, activeClaims: 0, projects: [], skills: {}, acceptedTasks: [], endorsements: [] });
  const task = (id: string) => {
    const t = tasks[Number(id)];
    if (!t) throw new Error("task not found");
    return t;
  };
  const project = (id: string | number) => {
    const p = projects[Number(id)];
    if (!p) throw new Error("project not found");
    return p;
  };
  const must = (ok: boolean, msg: string) => {
    if (!ok) throw new Error(msg);
  };

  const fns: Record<RealmFunc, (caller: string, a: string[]) => void> = {
    CreateProject(caller, [name, description, repoURL]) {
      must(name.trim() !== "", "name required");
      projects.push({ id: projects.length, name: name.trim(), description, repoURL, maintainer: caller, createdAt: st.clock });
    },
    PublishTask(caller, [pid, title, description, skills, reward, deadline]) {
      must(project(pid).maintainer === caller, "only the maintainer can publish tasks");
      must(title.trim() !== "", "title required");
      const dl = Number(deadline);
      must(dl === 0 || dl > st.clock, "deadline must be in the future");
      tasks.push({
        id: tasks.length, projectId: Number(pid), title: title.trim(), description,
        skills: skills.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
        reward, deadline: dl, overdue: false, status: "open", contributor: "", workURL: "", feedback: "", endorsed: false,
        createdAt: st.clock, claimedAt: 0, submittedAt: 0, reviewedAt: 0,
      });
    },
    ClaimTask(caller, [id]) {
      const t = task(id);
      must(t.status === "open", "task is not open");
      must(project(t.projectId).maintainer !== caller, "maintainers cannot claim their own tasks");
      must(!(t.deadline > 0 && st.clock > t.deadline), "task deadline has passed");
      const p = prof(caller);
      must(p.activeClaims < MAX_ACTIVE_CLAIMS, "too many active claims: finish or release one first");
      p.activeClaims++;
      Object.assign(t, { status: "claimed", contributor: caller, claimedAt: st.clock });
    },
    ReleaseTask(caller, [id]) {
      const t = task(id);
      must(t.status === "claimed" || t.status === "rejected", "task is not claimed");
      must(caller === t.contributor || caller === project(t.projectId).maintainer, "only the contributor or maintainer can release a task");
      prof(t.contributor).activeClaims--;
      Object.assign(t, { status: "open", contributor: "", workURL: "", feedback: "", claimedAt: 0, submittedAt: 0, reviewedAt: 0 });
    },
    SubmitWork(caller, [id, url]) {
      const t = task(id);
      must(t.contributor === caller, "only the assigned contributor can submit");
      must(t.status === "claimed" || t.status === "rejected", "task is not awaiting a submission");
      must(url.trim() !== "", "work URL required");
      Object.assign(t, { workURL: url, status: "submitted", submittedAt: st.clock });
      prof(caller).submissions++;
    },
    Review(caller, [id, accept, feedback]) {
      const t = task(id);
      must(project(t.projectId).maintainer === caller, "only the maintainer can review");
      must(t.status === "submitted", "nothing to review");
      Object.assign(t, { feedback, reviewedAt: st.clock });
      const p = prof(t.contributor);
      if (accept !== "true") {
        t.status = "rejected";
        p.rejected++;
        return;
      }
      t.status = "accepted";
      p.activeClaims--;
      p.accepted++;
      p.acceptedTasks.push(t.id);
      if (!p.projects.includes(t.projectId)) p.projects.push(t.projectId);
      for (const s of t.skills) p.skills[s] = (p.skills[s] ?? 0) + 1;
    },
    Endorse(caller, [id, note]) {
      const t = task(id);
      must(project(t.projectId).maintainer === caller, "only the maintainer can endorse");
      must(t.status === "accepted", "only accepted work can be endorsed");
      must(!t.endorsed, "already endorsed");
      must(note.trim().length > 0 && note.trim().length <= 280, "note must be 1-280 characters");
      t.endorsed = true;
      const e: Endorsement = { taskId: t.id, from: caller, note: note.trim(), createdAt: st.clock };
      prof(t.contributor).endorsements.push(e);
    },
  };

  return {
    kind: "mock",
    async load() {
      return structuredClone({ projects, tasks, profiles });
    },
    async call(caller, fn, args) {
      await new Promise((r) => setTimeout(r, 700)); // feel like a block
      st.clock = Math.max(st.clock + 60, Math.floor(Date.now() / 1000));
      fns[fn](caller, args);
      st.height++;
      st.savedAt = Date.now();
      window.localStorage.setItem(DEMO_KEY, JSON.stringify(st));
      return { hash: `demo-${st.height}`, height: String(st.height) };
    },
  };
}

let instance: Backend | undefined;
export function backend(): Backend {
  return (instance ??= config.source === "chain" ? chainBackend : createDemo());
}

// Realm panics come back wrapped in VM noise; keep the sentence a person can act on.
const friendly: [RegExp, string][] = [
  [/task is not open/, "Someone already claimed this task."],
  [/maintainers cannot claim/, "Maintainers can't claim their own project's tasks."],
  [/too many active claims/, "You already hold 3 tasks. Finish or release one first."],
  [/deadline has passed/, "This task's deadline has passed."],
  [/deadline must be in the future/, "Pick a deadline in the future."],
  [/only the maintainer/, "Only this project's maintainer can do that."],
  [/only the assigned contributor/, "Only the contributor who claimed this task can submit."],
  [/rejected by (the )?user|user (rejected|denied|cancel)|TRANSACTION_REJECTED/i, "You cancelled the transaction in your wallet."],
  [/insufficient/i, "Your account doesn't have enough GNOT for gas. Get some from the faucet."],
];

export function explain(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  for (const [re, text] of friendly) if (re.test(msg)) return text;
  const m = msg.match(/panic: ([^\n]+)/) ?? msg.match(/abort: ([^\n]+)/);
  const s = (m ? m[1] : msg).trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
