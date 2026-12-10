// The OpenTask rules for the in-browser demo: a line-for-line mirror of
// gno/r/opentask/opentask.gno. Change both together; the realm tests and
// scripts/seed.mjs (which replays lib/demo-story.json on a real chain) catch drift.
import { ALL_CATEGORIES, type Contribution, type Evidence, type EvidenceKind, type Profile, type Project, type Task } from "./types";

export type RealmFunc =
  | "SetProfile"
  | "CreateProject"
  | "UpdateProject"
  | "AddAdmin"
  | "RemoveAdmin"
  | "PublishTask"
  | "ClaimTask"
  | "Apply"
  | "AssignTask"
  | "ReleaseTask"
  | "SubmitWork"
  | "Review";

export interface World {
  projects: Project[];
  tasks: Task[];
  contributions: Contribution[];
  profiles: Record<string, Profile>;
  clock: number; // unix seconds, the "block time" of the next call
}

const MAX_ACTIVE = 3;
const EVIDENCE_KINDS: EvidenceKind[] = ["pr", "repo", "design", "doc", "report", "other"];

export function emptyProfile(address: string): Profile {
  return {
    address, handle: "", headline: "", skills: [], interests: [], joinedAt: 0,
    contributions: [], projects: [], provenSkills: {}, categories: {},
    submissions: 0, revisions: 0, rejections: 0, activeTasks: 0, applications: 0,
  };
}

const must = (ok: boolean, msg: string) => {
  if (!ok) throw new Error(msg);
};

function splitList(s: string, max: number): string[] {
  const out: string[] = [];
  for (const part of s.split(",")) {
    const p = part.trim().toLowerCase();
    if (!p || out.includes(p)) continue;
    must(p.length <= 32, "each item must be at most 32 characters");
    out.push(p);
  }
  must(out.length <= max, "too many items");
  return out;
}

const validURL = (u: string) => /^https?:\/\//.test(u) && u.length <= 300 && !/[\s]/.test(u);

function splitURLs(s: string): string[] {
  const out = s.split(",").map((u) => u.trim()).filter(Boolean);
  out.forEach((u) => must(validURL(u), "links must be http(s) URLs"));
  must(out.length <= 5, "too many links");
  return out;
}

// Same encoding the realm takes: one "kind|url" per line; a bare URL is "other".
export function encodeEvidence(ev: Evidence[]): string {
  return ev.map((e) => `${e.kind}|${e.url.trim()}`).join("\n");
}

function parseEvidence(s: string): Evidence[] {
  const out: Evidence[] = [];
  for (const raw of s.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const i = line.indexOf("|");
    const kind = (i >= 0 ? line.slice(0, i).trim() : "other") as EvidenceKind;
    const url = i >= 0 ? line.slice(i + 1).trim() : line;
    must(EVIDENCE_KINDS.includes(kind), "unknown evidence kind");
    must(validURL(url), "evidence must be http(s) links");
    out.push({ kind, url });
  }
  must(out.length > 0, "add at least one evidence link");
  must(out.length <= 5, "at most 5 evidence links");
  return out;
}

const bump = (m: Record<string, number>, k: string) => (m[k] = (m[k] ?? 0) + 1);


// Applies one realm call to the world, throwing the realm's panic message on failure.
export function applyCall(st: World, caller: string, fn: RealmFunc, args: string[]): void {
  const { projects, tasks, contributions, profiles } = st;
  const prof = (a: string) => (profiles[a] ??= { ...emptyProfile(a), joinedAt: st.clock });
  const task = (id: string) => {
    const t = tasks[Number(id)];
    must(!!t, "opportunity not found");
    return t;
  };
  const project = (id: string | number) => {
    const p = projects[Number(id)];
    must(!!p, "project not found");
    return p;
  };
  const isAdmin = (p: Project, a: string) => p.admins.includes(a);
  const mustAdmin = (p: Project, a: string) => must(isAdmin(p, a), "only a project admin can do that");
  const eligible = (t: Task, who: string) => {
    must(t.status === "open", "opportunity is not open");
    must(!isAdmin(project(t.projectId), who), "project admins cannot take their own project's opportunities");
    must(!(t.deadline > 0 && st.clock > t.deadline), "deadline has passed");
    const p = prof(who);
    must(p.activeTasks < MAX_ACTIVE, "too many active tasks: finish or release one first");
    return p;
  };
  const assign = (t: Task, who: string, p: Profile) => {
    p.activeTasks++;
    Object.assign(t, { status: "assigned", contributor: who, assignedAt: st.clock });
  };
  const reopen = (t: Task) => {
    prof(t.contributor).activeTasks--;
    Object.assign(t, { status: "open", contributor: "", assignedAt: 0 });
  };

  const fns: Record<RealmFunc, (caller: string, a: string[]) => void> = {
    SetProfile(caller, [handle, headline, skills, interests]) {
      const h = handle.trim();
      must(h.length > 0 && h.length <= 32, "handle must be 1-32 characters");
      must(headline.length <= 120, "headline must be at most 120 characters");
      Object.assign(prof(caller), { handle: h, headline: headline.trim(), skills: splitList(skills, 12), interests: splitList(interests, 12) });
    },
    CreateProject(caller, [name, description, logoURL, links]) {
      const n = name.trim();
      must(n.length > 0 && n.length <= 60, "name must be 1-60 characters");
      projects.push({ id: projects.length, name: n, description, logoURL: logoURL.trim(), links: splitURLs(links), owner: caller, admins: [caller], createdAt: st.clock });
    },
    UpdateProject(caller, [pid, description, logoURL, links]) {
      const p = project(pid);
      mustAdmin(p, caller);
      Object.assign(p, { description, logoURL: logoURL.trim(), links: splitURLs(links) });
    },
    AddAdmin(caller, [pid, admin]) {
      const p = project(pid);
      must(p.owner === caller, "only the project owner can manage admins");
      must(/^g1[0-9a-z]{38}$/.test(admin), "invalid address");
      must(!isAdmin(p, admin), "already an admin");
      must(p.admins.length < 10, "too many admins");
      p.admins.push(admin);
    },
    RemoveAdmin(caller, [pid, admin]) {
      const p = project(pid);
      must(p.owner === caller, "only the project owner can manage admins");
      must(admin !== p.owner, "the owner cannot be removed");
      must(isAdmin(p, admin), "not an admin");
      p.admins = p.admins.filter((a) => a !== admin);
    },
    PublishTask(caller, [pid, title, description, category, skills, requirements, instructions, reward, deadline, mode]) {
      mustAdmin(project(pid), caller);
      const t = title.trim();
      must(t.length > 0 && t.length <= 120, "title must be 1-120 characters");
      must((ALL_CATEGORIES as readonly string[]).includes(category), "unknown category");
      const m = mode || "claim";
      must(m === "claim" || m === "apply", "mode must be claim or apply");
      const dl = Number(deadline);
      must(dl === 0 || dl > st.clock, "deadline must be in the future");
      tasks.push({
        id: tasks.length, projectId: Number(pid), title: t, description, category: category as Task["category"],
        skills: splitList(skills, 10), requirements, instructions, reward, deadline: dl, overdue: false,
        mode: m as Task["mode"], status: "open", contributor: "", contribution: -1, applicants: 0,
        createdAt: st.clock, assignedAt: 0, submittedAt: 0, applications: [], submissions: [],
      });
    },
    ClaimTask(caller, [id]) {
      const t = task(id);
      must(t.mode === "claim", "this opportunity takes applications");
      assign(t, caller, eligible(t, caller));
    },
    Apply(caller, [id, note]) {
      const t = task(id);
      must(t.mode === "apply", "this opportunity is first come, first served: claim it");
      must(t.status === "open", "opportunity is not open");
      must(!isAdmin(project(t.projectId), caller), "project admins cannot take their own project's opportunities");
      must(!t.applications.some((a) => a.applicant === caller && a.status === "pending"), "you already applied");
      must(note.length <= 500, "note must be at most 500 characters");
      t.applications.push({ applicant: caller, note: note.trim(), status: "pending", createdAt: st.clock });
      prof(caller).applications++;
    },
    AssignTask(caller, [id, applicant]) {
      const t = task(id);
      mustAdmin(project(t.projectId), caller);
      const picked = t.applications.find((a) => a.applicant === applicant && a.status === "pending");
      must(!!picked, "no pending application from that address");
      const p = eligible(t, applicant);
      t.applications.forEach((a) => a.status === "pending" && (a.status = "declined"));
      picked!.status = "assigned";
      assign(t, applicant, p);
    },
    ReleaseTask(caller, [id]) {
      const t = task(id);
      must(t.status === "assigned" || t.status === "revision", "opportunity is not assigned");
      must(caller === t.contributor || isAdmin(project(t.projectId), caller), "only the contributor or a project admin can release it");
      reopen(t);
    },
    SubmitWork(caller, [id, evidence, note]) {
      const t = task(id);
      must(t.contributor === caller, "only the assigned contributor can submit");
      must(t.status === "assigned" || t.status === "revision", "opportunity is not awaiting a submission");
      const ev = parseEvidence(evidence);
      must(note.length <= 1000, "note must be at most 1000 characters");
      t.submissions.push({ contributor: caller, evidence: ev, note: note.trim(), createdAt: st.clock, decision: "", reviewer: "", feedback: "", reviewedAt: 0 });
      t.status = "submitted";
      t.submittedAt = st.clock;
      prof(caller).submissions++;
    },
    Review(caller, [id, decision, feedback]) {
      const t = task(id);
      mustAdmin(project(t.projectId), caller);
      must(caller !== t.contributor, "you cannot verify your own work");
      must(t.status === "submitted", "nothing to review");
      must(!((decision === "revise" || decision === "reject") && !feedback.trim()), "feedback is required when asking for changes or rejecting");
      must(["approve", "revise", "reject"].includes(decision), "decision must be approve, revise or reject");
      const s = t.submissions[t.submissions.length - 1];
      Object.assign(s, { reviewer: caller, feedback: feedback.trim(), reviewedAt: st.clock, decision });
      const p = prof(t.contributor);
      if (decision === "approve") {
        const c: Contribution = {
          id: contributions.length, taskId: t.id, projectId: t.projectId, contributor: t.contributor, title: t.title,
          category: t.category, skills: t.skills, evidence: s.evidence, approvedBy: caller, feedback: s.feedback, createdAt: st.clock,
        };
        contributions.push(c);
        t.status = "approved";
        t.contribution = c.id;
        p.activeTasks--;
        p.contributions.push(c.id);
        if (!p.projects.includes(t.projectId)) p.projects.push(t.projectId);
        bump(p.categories, t.category);
        t.skills.forEach((sk) => bump(p.provenSkills, sk));
      } else if (decision === "revise") {
        t.status = "revision";
        p.revisions++;
      } else {
        p.rejections++;
        reopen(t);
      }
    },
  };

  const f = fns[fn];
  if (!f) throw new Error(`unknown function ${fn}`);
  f(caller, args);
}

// Fields the realm computes when it is read.
export function derive<T extends World | Omit<World, "clock">>(s: T, clock: number): T {
  for (const t of s.tasks) {
    t.applicants = t.applications.filter((a) => a.status === "pending").length;
    t.overdue = t.deadline > 0 && clock > t.deadline && ["open", "assigned", "revision"].includes(t.status);
  }
  return s;
}
