"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { OpportunityRow } from "@/components/OpportunityRow";
import { PersonRow } from "@/components/Profile";
import { RecordDial, placeStops } from "@/components/RecordDial";
import {
  Arrow,
  CategoryTag,
  Empty,
  EvidenceList,
  ModeTag,
  ProjectLogo,
  Proof,
  ShieldIcon,
  SkillChip,
  Skeleton,
  StatusBadge,
  TickRing,
} from "@/components/ui";
import { exampleStory, type Snapshot } from "@/lib/backend";
import { proofURL } from "@/lib/config";
import { fmtDate, shortAddr } from "@/lib/format";
import { ADDR } from "@/lib/mock";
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
  const { data, demo, ready } = useOpenTask();
  // Until the network answers, and while it has no finished work to show, the walkthrough borrows
  // the demo story and says so.
  const example = !demo && ready && !(data && showcase(data));
  const tale = example ? exampleStory() : data;
  const task = tale ? showcase(tale) : undefined;
  // These two panels are about named people in the demo story, whichever network is on.
  const story = demo ? data : ready ? exampleStory() : null;

  return (
    <>
      <Hero key={String(example)} data={tale} task={task} example={example} />
      <OpenIndex data={data} />
      <Workflow data={tale} task={task} example={example} />
      <Dashboards data={story} />
      <Talent data={data} />
      <WhyGno />
      <Close data={story} />
    </>
  );
}

/* ---------- 1. Hero: a record you can turn ---------- */

type Moment = { key: string; what: string; who?: string; when: number; why?: string; status: TaskStatus };

/** A name from the given data, which may be the example rather than the live network. */
const nameIn = (data: Snapshot, addr: string) => data.profiles[addr]?.handle || shortAddr(addr);

/** Everything that happened to an opportunity, oldest first. */
function trailOf(task: Task): Moment[] {
  const out: Moment[] = [];
  const submitted = new Set<string>();
  task.submissions.forEach((s, i) => {
    out.push({ key: `s${i}`, what: submitted.has(s.contributor) ? "Resubmitted" : "Submitted", who: s.contributor, when: s.createdAt, why: s.note || undefined, status: "submitted" });
    submitted.add(s.contributor);
    const verdict = s.decision === "approve" ? "Approved" : s.decision === "revise" ? "Changes requested" : s.decision === "reject" ? "Rejected" : "";
    const status: TaskStatus = s.decision === "approve" ? "approved" : s.decision === "revise" ? "revision" : "open";
    if (verdict) out.push({ key: `d${i}`, what: verdict, who: s.reviewer, when: s.reviewedAt, why: s.feedback || undefined, status });
  });
  if (task.assignedAt) out.push({ key: "a", what: task.mode === "claim" ? "Claimed" : "Assigned", who: task.contributor, when: task.assignedAt, status: "assigned" });
  // a stable sort keeps a submission before its own review when both carry the same second
  return out.sort((a, b) => a.when - b.when);
}

function Hero({ data, task, example }: { data: Snapshot | null; task?: Task; example: boolean }) {
  const { demo } = useOpenTask();
  const [at, setAt] = useState(0);
  const [touched, setTouched] = useState(false);
  const project = data && task ? data.projects[task.projectId] : undefined;
  const record = data && task ? data.contributions.find((c) => c.id === task.contribution) : undefined;
  const who = (addr: string) => data?.profiles[addr]?.handle || `${project?.name ?? "Project"} admin`;

  const moments = useMemo<Moment[]>(() => {
    if (!task) return [];
    const trail = trailOf(task);
    return [...trail, {
      key: "record",
      what: `Record #${task.contribution}`,
      when: trail.at(-1)?.when ?? 0,
      why: demo || example ? "The ring closes. On a live network this is written to Gno.land." : "Written to Gno.land, where anyone can check it.",
      status: "approved",
    }];
  }, [task, demo, example]);
  const stops = useMemo(() => {
    const places = placeStops(moments.slice(0, -1).map((m) => m.when));
    return moments.map((m, i) => ({ key: `${m.what}, ${fmtDate(m.when)}`, at: places[i] ?? 1 }));
  }, [moments]);

  const now = moments[Math.min(at, moments.length - 1)];
  const written = !!now && at === moments.length - 1;

  return (
    <section className="hero on-amber">
      <div className="wrap hero-stage">
        <h1><span>Do the work. </span><span>Prove your worth.</span></h1>
        <div className="hero-say">
          <p>Approved work on open projects becomes your verified record on Gno.land. Browsing needs no wallet.</p>
          <div className="flex flex-col gap-2.5">
            <Link href="/discover" className="btn btn-ink h-12 px-5 text-base">Find an opportunity <Arrow /></Link>
            <Link href="/dashboard?tab=projects" className="btn btn-line h-12 px-5 text-base">Register a project <Arrow /></Link>
          </div>
        </div>
        <RecordDial stops={stops} value={at} onChange={setAt} onTouch={() => setTouched(true)}>
          <div key={now?.key ?? "wait"} className="dial-read" aria-live={touched ? "polite" : "off"}>
            {now && (
              <>
                <time className="measured text-sm">{fmtDate(now.when)}</time>
                <p className="dial-what">{now.what}</p>
                <p className="text-base">
                  {now.who ? example ? <>by <span className="font-medium">{who(now.who)}</span></> : <>by <Link href={`/u/${now.who}`} title={now.who} className="font-medium underline underline-offset-4">{who(now.who)}</Link></> : <>on {who(task!.contributor)}&apos;s profile</>}
                </p>
                <p className="dial-why">{now.why && (now.who ? <>&ldquo;{now.why}&rdquo;</> : now.why)}</p>
              </>
            )}
          </div>
        </RecordDial>
        <article className="hero-record" data-written={written || undefined} aria-label="The record on the ring">
          {task && project && now ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2.5">
                  <ProjectLogo name={project.name} url={project.logoURL} size="size-8" />
                  <span className="truncate text-sm text-ink-2">{project.name}{example && ", example"}</span>
                </span>
                <span key={now.status} className="swap-in"><StatusBadge status={now.status} /></span>
              </div>
              {example ? <p className="text-title font-medium leading-tight">{task.title}</p> : <Link href={`/c/${task.contribution}`} className="link text-title font-medium leading-tight">{task.title}</Link>}
              {record && (
                <div className="stamp" inert={!written}>
                  <div className="flex flex-col gap-3">
                    <EvidenceList evidence={record.evidence} />
                    <p className="flex items-center justify-between gap-3 border-t border-rule pt-3 text-sm text-muted">
                      <span>Record <span className="measured text-cool">#{record.id}</span></span>
                      <Proof sub={`c/${record.id}`} example={example} />
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : <Skeleton className="h-24" />}
        </article>
      </div>
    </section>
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
        {data && rows.length === 0 ? (
          <div data-tour="index"><Empty title="Nothing open yet"><Link href="/dashboard?tab=projects" className="link">Register a project and publish the first one</Link></Empty></div>
        ) : <div data-tour="index" className="board">
          {data
            ? rows.map((t) => <OpportunityRow key={t.id} task={t} project={data.projects[t.projectId]} />)
            : [0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="border-b border-rule-2 py-7"><Skeleton className="h-12" /></div>)}
        </div>}
      </div>
    </section>
  );
}

/* ---------- 3. The workflow, pinned beside the opportunity it moves ---------- */

const STEPS = [
  { title: "Opportunity board", body: "A project admin publishes the task with acceptance criteria, a category and a deadline." },
  { title: "Claim or application", body: "Contributors claim it, or apply when the project picks its contributor." },
  { title: "Evidence submission", body: "Links to pull requests, repositories, design files, docs or reports." },
  { title: "Admin review", body: "Approve, ask for changes or reject, always with feedback for changes." },
  { title: "Contribution record", body: "Approval writes the record to Gno.land and it joins the contributor's profile." },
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

function Workflow({ data, task, example }: { data: Snapshot | null; task?: Task; example: boolean }) {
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
          <p className="lead text-ink-2">One {example && "example "}opportunity, from the board to a verified record.</p>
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
            {data && task ? <Stage data={data} task={task} step={step} example={example} /> : <Skeleton className="h-[520px]" />}
          </div>
        </div>
      </div>
    </section>
  );
}

function Stage({ data, task, step, example }: { data: Snapshot; task: Task; step: number; example: boolean }) {
  const project = data.projects[task.projectId];
  const last = task.submissions.at(-1);
  return (
    <div className="panels min-h-[520px]" aria-live="polite">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <span className="flex min-w-0 items-center gap-3">
            <ProjectLogo name={project?.name ?? "?"} url={project?.logoURL} size="size-9" />
            <span className="truncate text-sm text-ink-2">{project?.name}</span>
          </span>
          <TickRing lit={[0.04, 0.25, 0.48, 0.7, 1][step]} className="size-[120px]"><span key={step} className="swap-in text-3xl font-medium tracking-[-0.04em]">{step + 1}</span></TickRing>
        </div>
        <p className="text-title font-medium leading-tight">{task.title}</p>
        <div className="flex flex-wrap gap-2">
          <CategoryTag category={task.category} />
          <ModeTag mode={task.mode} />
          {task.skills.map((s) => <SkillChip key={s} skill={s} />)}
        </div>
      </div>
      <div key={step} className="p-6"><div className="swap-in flex flex-col gap-4">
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
            {task.mode === "claim" ? "Claimed" : "Assigned"} by <span className="text-accent">{nameIn(data, task.contributor)}</span> on{" "}
            <span className="measured text-cool">{fmtDate(task.assignedAt)}</span>
          </p>
        )}
        {step === 2 && last && (
          <>
            <p className="text-sm text-muted">
              Submitted by <span className="text-accent">{nameIn(data, last.contributor)}</span>, <span className="measured text-cool">{fmtDate(last.createdAt)}</span>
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
              <span className="measured text-cool">#{task.contribution}</span> is on {nameIn(data, task.contributor)}&apos;s profile.
            </p>
            {!example && <Link href={`/c/${task.contribution}`} className="link w-fit text-sm text-ink-2">Open the record</Link>}
          </>
        )}
      </div></div>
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
          <div role="tablist" aria-label="Dashboard" data-at={side === "projects" ? 1 : 0} className="switch rounded-md border border-rule-2 bg-paper-3 p-1">
            {(["contributors", "projects"] as const).map((s) => (
              <button
                key={s}
                role="tab"
                aria-selected={side === s}
                onClick={() => setSide(s)}
                className={`h-10 rounded-sm px-4 text-sm font-medium transition-colors ${side === s ? "text-accent-ink" : "text-muted hover:text-ink"}`}
              >
                For {s}
              </button>
            ))}
          </div>
          <p key={side} className="swap-in lead text-ink-2">
            {side === "contributors"
              ? "Set up a profile, hold up to three opportunities at a time, attach evidence and resubmit after feedback until it is approved."
              : "Register a project with its logo, links and admins, publish opportunities, and work through the review and applicant queues."}
          </p>
          <Link href={side === "contributors" ? "/dashboard" : "/dashboard?tab=projects"} className="btn btn-ghost">
            {side === "contributors" ? "Open your dashboard" : "Open the project dashboard"}
          </Link>
        </div>
        <div role="tabpanel" key={side} className="swap-in min-w-0">
          {!data ? <Skeleton className="h-[440px]" /> : side === "contributors" ? <ContributorPanel data={data} /> : <ProjectPanel data={data} />}
        </div>
      </div>
    </section>
  );
}

function ContributorPanel({ data }: { data: Snapshot }) {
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
          <span className="text-accent">{nameIn(data, p.address)}</span>, active <span className="measured text-cool">{p.activeTasks} of 3</span>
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
  const queue = data.tasks.filter((t) => t.status === "submitted" || (t.mode === "apply" && t.status === "open" && t.applicants)).slice(0, 4);
  return (
    <div className="panels min-h-[440px]">
      <p className="p-6 pb-4 text-sm text-muted">Review queue</p>
      {queue.map((t) => (
        <div key={t.id} className="flex items-center justify-between gap-4 px-6 py-4">
          <span className="min-w-0">
            <span className="block truncate">{t.title}</span>
            <span className="text-sm text-muted">
              {t.status === "submitted" ? <>from <span className="text-accent">{nameIn(data, t.contributor)}</span></> : <><span className="measured text-cool">{t.applicants}</span> applicant{t.applicants === 1 ? "" : "s"}</>}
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
        {data && people.length === 0 ? (
          <Empty title="Nobody has verified work yet">The first approved contribution puts its author here.</Empty>
        ) : <ul className="board">
          {data
            ? people.map((p) => (
                <PersonRow key={p.address} p={p} projects={data.projects} />
              ))
            : [0, 1, 2].map((i) => <li key={i} className="border-b border-rule-2 py-8"><Skeleton className="h-24" /></li>)}
        </ul>}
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
  const { demo } = useOpenTask();
  const p = data?.profiles[ADDR.mei];
  const json = p ? JSON.stringify({ handle: p.handle, provenSkills: p.provenSkills, categories: p.categories, contributions: p.contributions }, null, 2) : "";
  return (
    <section className="on-amber overflow-clip pt-[var(--section-gap-s)]">
      <div className="wrap">
        <h2 className="close-word">Build on proven work.</h2>
        <div className="mt-12 grid items-start gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="flex flex-col items-start gap-6 lg:pb-[var(--section-gap-s)]">
            <p className="lead">Any contract can call GetProfile, so a DAO or grant program can build on proven work.</p>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href="/discover" className="btn btn-ink h-12 px-5 text-base">Find an opportunity <Arrow /></Link>
              <Link href="/talent" className="btn btn-line h-12 px-5 text-base">Browse contributors</Link>
            </div>
            {!demo && <a href={proofURL()} target="_blank" rel="noopener" className="underline underline-offset-4">See the board on gnoweb</a>}
          </div>
          <div className="min-w-0 overflow-hidden rounded-t-lg bg-paper-3 text-ink">
            <p className="measured border-b border-rule px-5 py-3 text-sm text-muted">p := opentask.GetProfile(addr)</p>
            {p ? <pre className="measured overflow-x-auto p-5 text-sm leading-relaxed text-cool">{json}</pre> : <Skeleton className="m-5 h-64" />}
          </div>
        </div>
      </div>
    </section>
  );
}
