"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Avatar,
  CategoryTag,
  EvidenceList,
  ModeTag,
  ProjectLogo,
  Proof,
  ShieldIcon,
  SkillChip,
  Skeleton,
  StatusBadge,
  Stepper,
} from "@/components/ui";
import type { Snapshot } from "@/lib/backend";
import { fmtDate, relDays } from "@/lib/format";
import { ADDR, NOW } from "@/lib/mock";
import { useOpenTask } from "@/lib/store";
import { MVP_CATEGORIES, type Task, type TaskStatus } from "@/lib/types";

// Console: amber is a person, cool is what the chain wrote. Every panel on this page is
// OpenTask's own data (the chain, or the demo story replayed through the realm's rules).

/** The approved opportunity with the longest history: the record the hero shows. */
function showcase(data: Snapshot): Task | undefined {
  return data.tasks
    .filter((t) => t.status === "approved" && t.contribution >= 0)
    .sort((a, b) => b.submissions.length - a.submissions.length || b.id - a.id)[0];
}

export default function Home() {
  const { data } = useOpenTask();
  const task = data ? showcase(data) : undefined;

  return (
    <>
      <Hero data={data} task={task} />
      <OpenIndex data={data} />
      <Workflow data={data} task={task} />
      <Dashboards data={data} />
      <Talent data={data} />
      <WhyGno />
      <Close data={data} />
    </>
  );
}

/* ---------- 1. Hero: the record ---------- */

function Hero({ data, task }: { data: Snapshot | null; task?: Task }) {
  return (
    <section className="border-b border-rule">
      <div className="wrap grid min-h-[calc(100svh-var(--nav-h,72px))] items-center gap-x-12 gap-y-12 py-16 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:py-12">
        <div className="flex flex-col items-start gap-6">
          <h1>Do the work.<br /> Prove your worth.</h1>
          <p className="lead text-ink-2">Approved work on open projects becomes your verified record on Gno.land.</p>
          <div className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row">
            <Link href="/discover" className="btn btn-primary h-12 px-6 text-base">Find an opportunity</Link>
            <Link href="/dashboard?tab=projects" className="btn btn-ghost h-12 px-6 text-base">Register a project</Link>
          </div>
          <p className="text-sm text-muted">Browsing needs no wallet.</p>
        </div>
        <div className="min-w-0">{data && task ? <RecordTrail data={data} task={task} /> : <Skeleton className="h-[560px]" />}</div>
      </div>
    </section>
  );
}

type TrailEntry = { key: string; what: string; who?: string; when: number; why?: string; tone?: "ok" | "bad" };

function trailOf(task: Task): TrailEntry[] {
  const out: TrailEntry[] = [];
  const submitted = new Set<string>();
  task.submissions.forEach((s, i) => {
    out.push({ key: `s${i}`, what: submitted.has(s.contributor) ? "Resubmitted" : "Submitted", who: s.contributor, when: s.createdAt, why: s.note || undefined });
    submitted.add(s.contributor);
    const verdict = s.decision === "approve" ? "Approved" : s.decision === "revise" ? "Changes requested" : s.decision === "reject" ? "Rejected" : "";
    if (verdict) out.push({ key: `d${i}`, what: verdict, who: s.reviewer, when: s.reviewedAt, why: s.feedback || undefined, tone: s.decision === "approve" ? "ok" : "bad" });
  });
  if (task.assignedAt) out.push({ key: "a", what: task.mode === "claim" ? "Claimed" : "Assigned", who: task.contributor, when: task.assignedAt });
  // a stable sort keeps a submission before its own review when both carry the same second
  return out.sort((a, b) => a.when - b.when);
}

function RecordTrail({ data, task }: { data: Snapshot; task: Task }) {
  const project = data.projects[task.projectId];
  const who = (addr: string) => data.profiles[addr]?.handle || `${project?.name ?? "Project"} admin`;
  const record = data.contributions.find((c) => c.id === task.contribution);
  const trail = trailOf(task);
  return (
    <article data-tour="record" className="panels" aria-label="A verified contribution and how it was decided">
      <header className="flex flex-col gap-4 p-6">
        <div className="flex items-center justify-between gap-4">
          <span className="flex min-w-0 items-center gap-3">
            <ProjectLogo name={project?.name ?? "?"} url={project?.logoURL} size="size-9" />
            <span className="truncate text-sm text-ink-2">{project?.name}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-ok/40 bg-ok-soft px-2 py-0.5 text-xs font-medium text-ok">
            <ShieldIcon /> Verified
          </span>
        </div>
        <Link href={`/c/${task.contribution}`} className="link text-title font-medium leading-tight">{task.title}</Link>
      </header>
      <ol className="flex flex-col gap-0 px-6 py-5">
        {trail.map((e) => (
          <li key={e.key} className="relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-l border-rule-2 pb-4 pl-5 last:pb-0">
            <span className={`absolute -left-[4.5px] top-2 size-2 rounded-full ${e.tone === "ok" ? "bg-ok" : e.tone === "bad" ? "bg-bad" : "bg-rule-2"}`} aria-hidden />
            <p className="text-sm">
              <span className="font-medium text-ink">{e.what}</span>
              {e.who && <> by <Link href={`/u/${e.who}`} title={e.who} className="text-accent hover:underline">{who(e.who)}</Link></>}
            </p>
            <time className="measured text-sm text-cool">{fmtDate(e.when)}</time>
            {e.why && <p className="col-span-2 mt-1 text-sm text-ink-2">&ldquo;{e.why}&rdquo;</p>}
          </li>
        ))}
      </ol>
      {record && (
        <footer className="flex flex-col gap-3 p-6">
          <EvidenceList evidence={record.evidence} />
          <p className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-3 text-sm text-muted">
            <span>
              Record <span className="measured text-cool">#{record.id}</span> written {fmtDate(record.createdAt)}
            </span>
            <Proof sub={`c/${record.id}`} />
          </p>
        </footer>
      )}
    </article>
  );
}

/* ---------- 2. Open opportunities, as an index ---------- */

function OpenIndex({ data }: { data: Snapshot | null }) {
  const rows = data ? [...data.tasks.filter((t) => t.status === "open"), ...data.tasks.filter((t) => t.status !== "open" && t.status !== "approved")].slice(0, 6) : [];
  return (
    <section className="py-[var(--section-gap)]">
      <div className="wrap">
        <div className="mb-12 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-4">
            <h2>Open opportunities.</h2>
            <p className="lead text-ink-2">Development, design and writing work from real projects.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {MVP_CATEGORIES.map((c) => (
              <Link key={c} href={`/discover?category=${c}`} className="btn btn-ghost capitalize">{c}</Link>
            ))}
            <Link href="/discover" className="btn btn-ghost">See every opportunity</Link>
          </div>
        </div>
        <div data-tour="index" className="panels">
          <div className="hidden grid-cols-[minmax(0,5fr)_minmax(0,2fr)_minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1.5fr)] gap-6 px-6 py-3 text-sm text-muted lg:grid" aria-hidden>
            <span>Opportunity</span><span>Category</span><span>Status</span><span>Reward</span><span className="text-right">Due</span>
          </div>
          {data
            ? rows.map((t) => <IndexRow key={t.id} task={t} project={data.projects[t.projectId]?.name} />)
            : [0, 1, 2, 3].map((i) => <div key={i} className="h-20 p-6"><Skeleton className="h-6" /></div>)}
        </div>
      </div>
    </section>
  );
}

function IndexRow({ task: t, project }: { task: Task; project?: string }) {
  return (
    <Link
      href={`/opportunities/${t.id}`}
      className="grid items-center gap-x-6 gap-y-2 px-6 py-5 transition-colors hover:bg-raised lg:grid-cols-[minmax(0,5fr)_minmax(0,2fr)_minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1.5fr)]"
    >
      <span className="min-w-0">
        <span className="block text-lg font-medium text-ink">{t.title}</span>
        <span className="mt-0.5 block text-sm text-muted">{project}</span>
      </span>
      <span className="flex flex-wrap items-center gap-2"><CategoryTag category={t.category} /><ModeTag mode={t.mode} /></span>
      <span><StatusBadge status={t.status} overdue={t.overdue} /></span>
      <span className="measured text-sm text-ink-2">{t.reward || "No reward"}</span>
      <span className="measured text-sm text-cool lg:text-right">{t.deadline ? relDays(t.deadline, NOW) : "No deadline"}</span>
    </Link>
  );
}

/* ---------- 3. The workflow, pinned beside the opportunity it moves ---------- */

const STEPS = [
  { title: "Opportunity board", body: "A project admin publishes the task with acceptance criteria, a category and a deadline.", status: "open" },
  { title: "Claim or application", body: "Contributors claim it, or apply when the project picks its contributor.", status: "assigned" },
  { title: "Evidence submission", body: "Links to pull requests, repositories, design files, docs or reports.", status: "submitted" },
  { title: "Admin review", body: "Approve, ask for changes or reject, always with feedback for changes.", status: "submitted" },
  { title: "Contribution record", body: "Approval writes the record to Gno.land and it joins the contributor's profile.", status: "approved" },
] as const;

const wideQuery = "(min-width: 64rem)";
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(wideQuery);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(wideQuery).matches,
    () => true,
  );
}

function Workflow({ data, task }: { data: Snapshot | null; task?: Task }) {
  const [active, setActive] = useState(0);
  const wide = useWide();
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.step))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  const step = wide ? active : STEPS.length - 1;

  return (
    <section className="border-y border-rule bg-paper-3 py-[var(--section-gap-l)]">
      <div className="wrap">
        <div className="mb-16 flex max-w-3xl flex-col gap-4">
          <h2>From task to record.</h2>
          <p className="lead text-ink-2">One opportunity, from the board to a verified record.</p>
        </div>
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <ol className="flex flex-col">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                ref={(el) => { refs.current[i] = el; }}
                data-step={i}
                className={`flex flex-col gap-2 border-l-2 py-8 pl-6 transition-colors lg:min-h-[44vh] lg:justify-center ${i === step && wide ? "border-accent" : "border-rule"}`}
              >
                <span className="measured text-sm text-muted">{i + 1} of {STEPS.length}</span>
                <h3>{s.title}</h3>
                <p className="text-ink-2">{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="min-w-0 lg:sticky lg:top-[calc(var(--nav-h,72px)+48px)] lg:self-start">
            {data && task ? <Stage data={data} task={task} step={step} /> : <Skeleton className="h-[520px]" />}
          </div>
        </div>
      </div>
    </section>
  );
}

function Stage({ data, task, step }: { data: Snapshot; task: Task; step: number }) {
  const { name } = useOpenTask();
  const project = data.projects[task.projectId];
  const last = task.submissions.at(-1);
  const status: TaskStatus = STEPS[step].status;
  return (
    <div className="panels min-h-[520px]" aria-live="polite">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-center justify-between gap-4">
          <span className="flex min-w-0 items-center gap-3">
            <ProjectLogo name={project?.name ?? "?"} url={project?.logoURL} size="size-9" />
            <span className="truncate text-sm text-ink-2">{project?.name}</span>
          </span>
          <StatusBadge status={status} />
        </div>
        <p className="text-title font-medium leading-tight">{task.title}</p>
        <div className="flex flex-wrap gap-2">
          <CategoryTag category={task.category} />
          <ModeTag mode={task.mode} />
          {task.skills.map((s) => <SkillChip key={s} skill={s} />)}
        </div>
        <Stepper status={status} />
      </div>
      <div className="flex flex-col gap-4 p-6">
        {step === 0 && (
          <>
            <p className="text-sm text-muted">Acceptance criteria</p>
            <p className="text-ink-2">{task.requirements || task.description}</p>
            <p className="text-sm text-muted">
              Reward <span className="measured text-ink-2">{task.reward || "none"}</span>
            </p>
          </>
        )}
        {step === 1 && (
          <p className="text-ink-2">
            {task.mode === "claim" ? "Claimed" : "Assigned"} by <span className="text-accent">{name(task.contributor)}</span> on{" "}
            <span className="measured text-cool">{fmtDate(task.assignedAt)}</span>
          </p>
        )}
        {step === 2 && last && (
          <>
            <p className="text-sm text-muted">
              Submitted by <span className="text-accent">{name(last.contributor)}</span>, <span className="measured text-cool">{fmtDate(last.createdAt)}</span>
            </p>
            <EvidenceList evidence={last.evidence} />
          </>
        )}
        {step === 3 && last && (
          <>
            <p className="text-sm text-muted">Feedback for the contributor</p>
            <p className="rounded-md border border-rule bg-paper-3 p-4 text-ink-2">{last.feedback || "Looks good."}</p>
            <div className="grid grid-cols-3 gap-2" aria-hidden>
              <span className="btn btn-primary">Approve</span>
              <span className="btn btn-ghost">Request changes</span>
              <span className="btn btn-danger">Reject</span>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <p className="text-ink-2">
              Approved by <span className="text-accent">{data.profiles[last?.reviewer ?? ""]?.handle || `${project?.name} admin`}</span>. Record{" "}
              <span className="measured text-cool">#{task.contribution}</span> is on {name(task.contributor)}&apos;s profile.
            </p>
            <Link href={`/c/${task.contribution}`} className="link w-fit text-sm text-ink-2">Open the record</Link>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- 4. Both sides, behind one switch ---------- */

function Dashboards({ data }: { data: Snapshot | null }) {
  const [side, setSide] = useState<"contributors" | "projects">("contributors");
  return (
    <section className="py-[var(--section-gap)]">
      <div className="wrap grid items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex flex-col items-start gap-6">
          <h2>Two dashboards.</h2>
          <div role="tablist" aria-label="Dashboard" className="inline-flex rounded-md border border-rule-2 bg-paper-3 p-1">
            {(["contributors", "projects"] as const).map((s) => (
              <button
                key={s}
                role="tab"
                aria-selected={side === s}
                onClick={() => setSide(s)}
                className={`h-10 rounded-sm px-4 text-sm font-medium transition-colors ${side === s ? "bg-paper-2 text-ink" : "text-muted hover:text-ink"}`}
              >
                For {s}
              </button>
            ))}
          </div>
          <p className="lead text-ink-2">
            {side === "contributors"
              ? "Set up a profile, hold up to three opportunities at a time, attach evidence and resubmit after feedback until it is approved."
              : "Register a project with its logo, links and admins, publish opportunities, and work through the review and applicant queues."}
          </p>
          <Link href={side === "contributors" ? "/dashboard" : "/dashboard?tab=projects"} className="btn btn-ghost">
            {side === "contributors" ? "Open your dashboard" : "Open the project dashboard"}
          </Link>
        </div>
        <div role="tabpanel" className="min-w-0">
          {!data ? <Skeleton className="h-[440px]" /> : side === "contributors" ? <ContributorPanel data={data} /> : <ProjectPanel data={data} />}
        </div>
      </div>
    </section>
  );
}

function ContributorPanel({ data }: { data: Snapshot }) {
  const { name } = useOpenTask();
  const p = data.profiles[ADDR.kofi];
  const mine = data.tasks.filter((t) => t.contributor === ADDR.kofi && t.status !== "approved");
  if (!p) return null;
  return (
    <div className="panels min-h-[440px] grid-cols-1 sm:grid-cols-2">
      <div className="flex flex-col gap-3 p-6">
        <p className="text-sm text-muted">Says about themselves</p>
        <div className="flex flex-wrap gap-1.5">{p.skills.map((s) => <SkillChip key={s} skill={s} />)}</div>
      </div>
      <div className="flex flex-col gap-3 p-6">
        <p className="inline-flex items-center gap-1.5 text-sm text-ok"><ShieldIcon /> Proven by approved work</p>
        <div className="flex flex-wrap gap-1.5">{Object.entries(p.provenSkills).map(([s, n]) => <SkillChip key={s} skill={s} count={n} />)}</div>
      </div>
      <div className="flex flex-col gap-3 p-6 sm:col-span-2">
        <p className="text-sm text-muted">
          <span className="text-accent">{name(p.address)}</span>, active <span className="measured text-cool">{p.activeTasks} of 3</span>
        </p>
        {mine.map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-4 border-t border-rule pt-3">
            <span className="min-w-0 truncate">{t.title}</span>
            <StatusBadge status={t.status} />
          </div>
        ))}
      </div>
    </div>
  );
}

function ProjectPanel({ data }: { data: Snapshot }) {
  const { name } = useOpenTask();
  const queue = data.tasks.filter((t) => t.status === "submitted" || (t.mode === "apply" && t.status === "open" && t.applicants)).slice(0, 4);
  return (
    <div className="panels min-h-[440px]">
      <p className="p-6 pb-4 text-sm text-muted">Review queue</p>
      {queue.map((t) => (
        <div key={t.id} className="flex items-center justify-between gap-4 px-6 py-4">
          <span className="min-w-0">
            <span className="block truncate">{t.title}</span>
            <span className="text-sm text-muted">
              {t.status === "submitted" ? <>from <span className="text-accent">{name(t.contributor)}</span></> : <><span className="measured text-cool">{t.applicants}</span> applicant{t.applicants === 1 ? "" : "s"}</>}
            </span>
          </span>
          <span className="btn btn-primary h-9 shrink-0" aria-hidden>{t.status === "submitted" ? "Review" : "Choose"}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- 5. Talent, by proof ---------- */

function Talent({ data }: { data: Snapshot | null }) {
  const people = Object.values(data?.profiles ?? {})
    .filter((p) => p.contributions.length)
    .sort((a, b) => b.contributions.length - a.contributions.length)
    .slice(0, 3);
  return (
    <section className="border-t border-rule py-[var(--section-gap)]">
      <div className="wrap">
        <div className="mb-12 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-3xl flex-col gap-4">
            <h2>Talent search.</h2>
            <p className="lead text-ink-2">Projects filter contributors by proven skill, category and the projects that verified their work.</p>
          </div>
          <Link href="/talent" className="btn btn-ghost">Browse contributors</Link>
        </div>
        <div className="grid gap-8 md:grid-cols-3">
          {data
            ? people.map((p) => (
                <Link key={p.address} href={`/u/${p.address}`} className="card-link flex min-h-[280px] flex-col gap-5 p-8">
                  <span className="flex items-center gap-4">
                    <Avatar address={p.address} size="size-12" />
                    <span className="min-w-0">
                      <span className="block text-title font-medium text-accent">@{p.handle}</span>
                      <span className="block truncate text-sm text-muted">{p.headline}</span>
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-1.5">
                    {Object.entries(p.provenSkills).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([s, n]) => <SkillChip key={s} skill={s} count={n} />)}
                  </span>
                  <span className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-rule pt-4 text-sm text-muted">
                    <span className="inline-flex items-center gap-1.5 text-ok"><ShieldIcon /> {p.contributions.length} verified</span>
                    <span className="min-w-0">{p.projects.map((id) => data.projects[id]?.name).filter(Boolean).join(", ")}</span>
                  </span>
                </Link>
              ))
            : [0, 1, 2].map((i) => <Skeleton key={i} className="h-[280px]" />)}
        </div>
      </div>
    </section>
  );
}

/* ---------- 6. Why Gno.land, as questions ---------- */

const QUESTIONS = [
  {
    q: "Can an admin verify their own work?",
    a: "No. The rule lives in the contract code. Even an admin who took a task cannot approve it.",
    code: `if who == t.Contributor {\n  panic("you cannot verify your own work")\n}`,
  },
  {
    q: "Where can anyone check a record?",
    a: "Each contribution, project and profile has a public page on Gno.land. Every record here links to one.",
    code: `Render("c/3")\n# Verified contribution #3\n- Approved by: g1…\n## Evidence`,
  },
  {
    q: "What goes on-chain?",
    a: "Projects, decisions and approved records. Evidence stays where it is hosted; no personal details go on-chain.",
  },
];

function WhyGno() {
  return (
    <section className="border-t border-rule py-[var(--section-gap)]">
      <div className="wrap grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <h2 className="lg:sticky lg:top-[calc(var(--nav-h,72px)+48px)] lg:self-start">Why records live on Gno.land.</h2>
        <dl className="flex flex-col">
          {QUESTIONS.map((x) => (
            <div key={x.q} className="grid gap-x-8 gap-y-4 border-t border-rule py-10 first:border-t-0 first:pt-0 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <dt><h3>{x.q}</h3></dt>
              <dd className="flex flex-col gap-4">
                <p className="text-ink-2">{x.a}</p>
                {x.code && <pre className="measured overflow-x-auto rounded-md border border-rule bg-paper-3 p-4 text-sm leading-relaxed text-cool">{x.code}</pre>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ---------- 7. Close: the profile any contract can read ---------- */

function Close({ data }: { data: Snapshot | null }) {
  const p = data?.profiles[ADDR.mei];
  const json = p ? JSON.stringify({ handle: p.handle, provenSkills: p.provenSkills, categories: p.categories, contributions: p.contributions }, null, 2) : "";
  return (
    <section className="border-t border-rule bg-paper-2 py-[var(--section-gap-s)]">
      <div className="wrap grid items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex flex-col items-start gap-6">
          <h2>Build on proven work.</h2>
          <p className="lead text-ink-2">Any contract can call GetProfile, so a DAO or grant program can build on proven work.</p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/discover" className="btn btn-primary h-12 px-6 text-base">Find an opportunity</Link>
            <Link href="/talent" className="btn btn-ghost h-12 px-6 text-base">Browse contributors</Link>
          </div>
          <Proof sub="" label="See the board on gnoweb" />
        </div>
        <div className="min-w-0 overflow-hidden rounded-lg border border-rule bg-paper-3">
          <p className="measured border-b border-rule px-5 py-3 text-sm text-muted">p := opentask.GetProfile(addr)</p>
          {p ? <pre className="measured overflow-x-auto p-5 text-sm leading-relaxed text-cool">{json}</pre> : <Skeleton className="m-5 h-64" />}
        </div>
      </div>
    </section>
  );
}
