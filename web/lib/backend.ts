// Two back ends behind one interface: the live realm (RPC + Adena) and an
// in-browser demo that applies the same rules as gno/r/opentask/opentask.gno.
// Keep the demo rules in step with the realm and scripts/seed.sh.
import { config } from "./config";
import * as demo from "./mock";
import { getMode, type Mode } from "./mode";
import { applyCall, derive, type RealmFunc, type World } from "./rules";
import type { Contribution, Profile, Project, Task } from "./types";

export { emptyProfile, encodeEvidence, type RealmFunc } from "./rules";

export interface Snapshot {
  projects: Project[];
  tasks: Task[];
  contributions: Contribution[];
  profiles: Record<string, Profile>;
}

export interface TxResult {
  hash: string;
  height: string;
}

export interface Backend {
  kind: "mock" | "chain";
  load(): Promise<Snapshot>;
  task(id: number): Promise<Task>; // full detail: applications, submissions
  call(caller: string, fn: RealmFunc, args: string[]): Promise<TxResult>;
}

/* ---------------- chain ---------------- */

function b64(s: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(s)));
}

function unb64(s: string): string {
  return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
}

const PATIENCE = [5000, 10000, 15000]; // a public node sometimes stalls: give up and ask again

async function post(body: string): Promise<unknown> {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(config.rpc, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(PATIENCE[i]),
      });
      if (!res.ok) throw new Error(`RPC ${res.status}`);
      return await res.json();
    } catch (e) {
      if (i === PATIENCE.length - 1) throw e;
    }
  }
}

type Reply = { id: number; error?: { message?: string }; result?: { response?: { ResponseBase?: { Error?: unknown; Log?: string; Data?: string } } } };

// Calls realm getters that return a JSON string and parses each one. Several go out as one request.
async function qevalAll(exprs: string[]): Promise<unknown[]> {
  if (!exprs.length) return [];
  const calls = exprs.map((expr, id) => ({ jsonrpc: "2.0", id, method: "abci_query", params: { path: "vm/qeval_json", data: b64(`${config.realm}.${expr}`) } }));
  const body = (await post(JSON.stringify(calls))) as Reply[] | Reply;
  if (!Array.isArray(body)) throw new Error(body.error?.message ?? "RPC error");
  return exprs.map((_, id) => {
    const reply = body.find((r) => Number(r.id) === id);
    if (!reply || reply.error) throw new Error(reply?.error?.message ?? "RPC error");
    const base = reply.result?.response?.ResponseBase;
    if (base?.Error) throw new Error(base.Log || "query failed");
    const raw = unb64(base?.Data ?? "");
    // Nodes reply {"results":[TypedValue…]}; the docs show a bare [TypedValue…]. Accept both.
    type Typed = { V?: { value?: string } };
    const parsed = JSON.parse(raw) as Typed[] | { results?: Typed[] };
    const typed = Array.isArray(parsed) ? parsed : (parsed.results ?? []);
    const value = typed[0]?.V?.value;
    if (value === undefined) throw new Error(`unexpected qeval_json reply: ${raw.slice(0, 120)}`);
    return JSON.parse(value);
  });
}

export async function qeval<T>(expr: string): Promise<T> {
  return (await qevalAll([expr]))[0] as T;
}

type AdenaReply<T = unknown> = { code: number; status: string; type: string; message: string; data: T };
type Adena = {
  AddEstablish(name: string): Promise<AdenaReply>;
  GetAccount(): Promise<AdenaReply<{ address: string; chainId: string; status: string }>>;
  AddNetwork(n: { chainId: string; rpcUrl: string; chainName: string }): Promise<AdenaReply>;
  SwitchNetwork(chainId: string): Promise<AdenaReply>;
  DoContract(tx: { messages: { type: string; value: unknown }[]; memo?: string }): Promise<
    AdenaReply<{ hash: string; height: string; deliverTx?: { ResponseBase?: { Log?: string; Error?: unknown } } }>
  >;
};

export function adena(): Adena | undefined {
  return typeof window === "undefined" ? undefined : (window as unknown as { adena?: Adena }).adena;
}

// List views from the chain are light; detail fields arrive with task(id).
const LIGHT: Pick<Task, "description" | "requirements" | "instructions" | "applications" | "submissions"> = {
  description: "", requirements: "", instructions: "", applications: [], submissions: [],
};

const chainBackend: Backend = {
  kind: "chain",
  async load() {
    const [projects, tasks, contributions, contributors] = (await qevalAll([
      "GetProjects()", `GetTasks("", -1)`, `GetContributions("")`, "GetContributors()",
    ])) as [Project[], Task[], Contribution[], Profile[]];
    // Applications are detail-only on the chain; the dashboard lists them per contributor,
    // so fetch the detail of apply-mode opportunities (a handful) up front.
    const details = (await qevalAll(tasks.filter((t) => t.mode === "apply").map((t) => `GetTask(${t.id})`))) as Task[];
    const full = new Map(details.map((d) => [d.id, d]));
    return {
      projects,
      tasks: tasks.map((t) => ({ ...LIGHT, ...t, ...(full.has(t.id) ? { applications: full.get(t.id)!.applications } : {}) })),
      contributions,
      profiles: Object.fromEntries(contributors.map((p) => [p.address, p])),
    };
  },
  task: (id) => qeval<Task>(`GetTask(${Number(id)})`),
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

const DEMO_KEY = "opentask:demo-state:v2";

type DemoState = World & { height: number; savedAt?: number };

function freshDemo(): DemoState {
  return { ...demo.world(), height: 48210 };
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
  demoBackend = undefined;
}

function createDemo(): Backend {
  const st = loadDemo();
  return {
    kind: "mock",
    async load() {
      const { projects, tasks, contributions, profiles } = st;
      return derive(structuredClone({ projects, tasks, contributions, profiles }), st.clock);
    },
    async task(id) {
      const t = st.tasks[id];
      if (!t) throw new Error("opportunity not found");
      return structuredClone(t);
    },
    async call(caller, fn, args) {
      await new Promise((r) => setTimeout(r, 700)); // feel like a block
      st.clock = Math.max(st.clock + 60, Math.floor(Date.now() / 1000));
      applyCall(st, caller, fn, args);
      st.height++;
      st.savedAt = Date.now();
      window.localStorage.setItem(DEMO_KEY, JSON.stringify(st));
      return { hash: `demo-${st.height}`, height: String(st.height) };
    },
  };
}

let demoBackend: Backend | undefined;
export function backend(mode: Mode = getMode()): Backend {
  return mode === "live" ? chainBackend : (demoBackend ??= createDemo());
}

// The untouched demo story: what the homepage shows as an example while the network has no records yet.
let story: Snapshot | undefined;
export function exampleStory(): Snapshot {
  return (story ??= demo.world());
}

// Realm panics come back wrapped in VM noise; keep the sentence a person can act on.
const friendly: [RegExp, string][] = [
  [/opportunity is not open/, "Someone else already has this opportunity."],
  [/admins cannot take their own/, "Project admins can't take their own project's opportunities."],
  [/too many active tasks/, "You already hold 3 opportunities. Finish or release one first."],
  [/deadline has passed/, "This opportunity's deadline has passed."],
  [/cannot verify your own work/, "You can't verify your own work."],
  [/only a project admin/, "Only this project's admins can do that."],
  [/only the assigned contributor/, "Only the assigned contributor can submit."],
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
