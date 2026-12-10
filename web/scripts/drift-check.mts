// Compares a seeded chain with the in-browser demo, field by field (dates aside).
// Run after scripts/seed.sh:  cd web && npx tsx scripts/drift-check.mts
// Any difference means lib/rules.ts and the realm disagree.
import { world } from "../lib/mock";
import type { Contribution, Profile, Project, Task } from "../lib/types";

const RPC = process.env.NEXT_PUBLIC_GNO_RPC ?? "http://127.0.0.1:26657";
const REALM = process.env.NEXT_PUBLIC_REALM_PATH ?? "gno.land/r/davidkirit/opentask";

async function q<T>(expr: string): Promise<T> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "abci_query", params: { path: "vm/qeval_json", data: Buffer.from(`${REALM}.${expr}`).toString("base64") } }),
  });
  const body = await res.json();
  const raw = Buffer.from(body.result.response.ResponseBase.Data, "base64").toString();
  const parsed = JSON.parse(raw);
  const typed = Array.isArray(parsed) ? parsed : parsed.results;
  return JSON.parse(typed[0].V.value) as T;
}

const sortObj = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).sort());
const pick = {
  project: (p: Project) => ({ id: p.id, name: p.name, owner: p.owner, admins: p.admins, links: p.links }),
  task: (t: Task) => ({
    id: t.id, projectId: t.projectId, title: t.title, category: t.category, skills: t.skills, mode: t.mode, status: t.status,
    contributor: t.contributor, contribution: t.contribution, applicants: t.applicants,
    applications: t.applications.map((a) => [a.applicant, a.status, a.note]),
    submissions: t.submissions.map((s) => [s.contributor, s.decision, s.reviewer, s.feedback, s.note, s.evidence]),
  }),
  record: (c: Contribution) => ({ id: c.id, taskId: c.taskId, projectId: c.projectId, contributor: c.contributor, category: c.category, skills: c.skills, evidence: c.evidence, approvedBy: c.approvedBy, feedback: c.feedback }),
  profile: (p: Profile) => ({
    handle: p.handle, headline: p.headline, skills: p.skills, interests: p.interests, contributions: p.contributions, projects: p.projects,
    provenSkills: sortObj(p.provenSkills), categories: sortObj(p.categories), submissions: p.submissions, revisions: p.revisions,
    rejections: p.rejections, activeTasks: p.activeTasks, applications: p.applications,
  }),
};

let diffs = 0;
const check = (what: string, a: unknown, b: unknown) => {
  const [x, y] = [JSON.stringify(a), JSON.stringify(b)];
  if (x !== y) {
    diffs++;
    console.log(`DIFF ${what}\n  demo:  ${x}\n  chain: ${y}`);
  }
};

const demo = world();
const [projects, contributions, contributors] = await Promise.all([
  q<Project[]>("GetProjects()"),
  q<Contribution[]>(`GetContributions("")`),
  q<Profile[]>("GetContributors()"),
]);
const tasks = await Promise.all(demo.tasks.map((t) => q<Task>(`GetTask(${t.id})`)));

check("project count", demo.projects.length, projects.length);
demo.projects.forEach((p, i) => check(`project ${i}`, pick.project(p), projects[i] && pick.project(projects[i])));
demo.tasks.forEach((t, i) => check(`task ${i}`, pick.task(t), pick.task(tasks[i])));
check("record count", demo.contributions.length, contributions.length);
demo.contributions.forEach((c, i) => check(`record ${i}`, pick.record(c), contributions[i] && pick.record(contributions[i])));
const chainProfiles = Object.fromEntries(contributors.map((p) => [p.address, p]));
for (const [addr, p] of Object.entries(demo.profiles)) {
  if (!p.handle && !p.submissions && !p.activeTasks && !p.applications) continue; // GetContributors lists only these
  check(`profile ${p.handle || addr}`, pick.profile(p), chainProfiles[addr] && pick.profile(chainProfiles[addr]));
}

console.log(diffs ? `\n${diffs} difference(s).` : `No drift: ${projects.length} projects, ${tasks.length} opportunities, ${contributions.length} records, ${contributors.length} contributors match.`);
process.exit(diffs ? 1 : 0);
