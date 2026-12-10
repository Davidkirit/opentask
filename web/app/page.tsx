"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { OpportunityCard } from "@/components/OpportunityCard";
import { ProfileStats } from "@/components/Profile";
import { Avatar, CategoryTag, EvidenceList, Proof, ShieldIcon, SkillChip, Skeleton, StatusBadge } from "@/components/ui";
import type { Snapshot } from "@/lib/backend";
import { fmtDate } from "@/lib/format";
import { ADDR } from "@/lib/mock";
import { useOpenTask } from "@/lib/store";
import { MVP_CATEGORIES } from "@/lib/types";

// Every visual on this page is OpenTask's own UI, drawn from the live data ([data-ui] marks a product mock).
export default function Home() {
  const { data, profile, name } = useOpenTask();
  const star = profile(ADDR.mei);
  const record = data?.contributions.filter((c) => c.contributor === star.address).at(-1) ?? data?.contributions.at(-1);
  const open = data?.tasks.filter((t) => t.status === "open") ?? [];

  return (
    <>
      {/* Hero: a contributor profile with a verified record */}
      <section
        data-enter
        className="hero -mt-16 flex min-h-svh flex-col border-b border-line"
        style={{
          background:
            "radial-gradient(60rem 30rem at 85% -10%, rgba(90,185,252,0.16), transparent 60%), radial-gradient(40rem 20rem at 0% 110%, rgba(90,185,252,0.07), transparent 60%)",
        }}
      >
        <div className="wrap flex flex-1 flex-col justify-center pb-16 pt-24 sm:pt-28">
        <div className="hero-text grid items-start gap-x-6 gap-y-12 lg:grid-cols-12">
          <div className="hero-enter flex min-w-0 flex-col gap-5 sm:gap-7 lg:col-span-6">
            <p className="font-mono text-sm text-accent">Do the work. Prove your worth. Unlock opportunities.</p>
            <h1 className="text-[2.1rem] font-medium leading-[1.05] tracking-[-0.04em] sm:text-6xl">
              The contribution and talent platform for open projects.
            </h1>
            <p className="max-w-xl text-base text-muted sm:text-lg">
              Take development, design and writing work from real projects, up to 3 at a time. Approved work becomes a verified record on Gno.land.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/discover" className="btn btn-primary h-12 px-6 text-base">
                Find an opportunity
              </Link>
              <Link href="/dashboard?tab=projects" className="btn btn-ghost h-12 px-6 text-base">
                Register a project
              </Link>
            </div>
            {data ? (
              <ProofFigures
                figures={[
                  [data.contributions.length, "verified contributions"],
                  [data.projects.length, "projects"],
                  [open.length, "open opportunities"],
                ]}
              />
            ) : (
              <Skeleton className="h-16 w-80" />
            )}
          </div>

          <div className="hero-enter hidden min-w-0 [animation-delay:120ms] lg:col-span-6 lg:col-start-7 lg:block">
            <div data-ui className="card overflow-hidden shadow-2xl shadow-black/60">
              <div className="flex items-center gap-2 border-b border-line bg-raised px-4 py-2.5">
                <span className="size-2.5 rounded-full bg-line" />
                <span className="size-2.5 rounded-full bg-line" />
                <span className="size-2.5 rounded-full bg-line" />
                <span className="ml-3 truncate font-mono text-xs text-muted">opentask / u / {name(star.address)}</span>
              </div>
              <div className="flex flex-col gap-5 p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <Avatar address={star.address} />
                  <div className="min-w-0">
                    <p className="font-medium">{name(star.address)}</p>
                    <p className="text-sm text-muted">{star.headline}</p>
                  </div>
                </div>
                {data ? <ProfileStats profile={star} compact /> : <Skeleton className="h-40" />}
                {record && data ? (
                  <div className="rounded-md border border-line bg-bg/60 p-4">
                    <p className="mb-3 inline-flex items-center gap-1.5 text-xs text-st-accepted">
                      <ShieldIcon /> Verified by {data.projects[record.projectId]?.name}, {fmtDate(record.createdAt)}
                    </p>
                    <p className="font-medium">{record.title}</p>
                    <div className="mt-3">
                      <EvidenceList evidence={record.evidence} />
                    </div>
                  </div>
                ) : (
                  <Skeleton className="h-32" />
                )}
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* The three problems, each answered by a part of the product */}
      <section className="flex min-h-svh flex-col border-b max-sm:min-h-[200svh] border-line">
        <div className="wrap flex flex-1 flex-col justify-center py-12 sm:py-20">
          <h2 className="max-w-3xl text-3xl font-medium tracking-tight sm:text-5xl">Three problems OpenTask solves.</h2>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            A list of skills on a CV is a claim. Approved work on a real project is evidence, and OpenTask is built around the evidence.
          </p>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            <Feature title="Discover page" body="Contributors find practical tasks from real projects, filtered by category and skill. Browsing needs no wallet.">
              <FragDiscover data={data} />
            </Feature>
            <Feature title="Contribution records" body="Each approved submission keeps its evidence, its reviewer and their feedback, apart from what people say about themselves.">
              <FragRecord data={data} />
            </Feature>
            <Feature title="Talent search" body="Projects filter contributors by proven skill, category and the projects that verified their work.">
              <FragTalent data={data} />
            </Feature>
          </div>
        </div>
      </section>

      {/* The lifecycle, beside the review panel that decides it */}
      <section className="flex min-h-svh flex-col border-b max-sm:min-h-[200svh] border-line bg-surface/50">
        <div className="wrap grid flex-1 content-center items-start gap-x-6 gap-y-12 py-12 sm:py-20 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="max-w-xl text-3xl font-medium tracking-tight sm:text-5xl">How an OpenTask opportunity becomes a verified record.</h2>
            <ol className="mt-10 flex flex-col">
              {[
                ["Opportunity board", "A project admin publishes the task with acceptance criteria, a category and a deadline."],
                ["Claim or application", "Contributors claim it, or apply when the project picks its contributor."],
                ["Evidence submission", "Links to pull requests, repositories, design files, docs or reports."],
                ["Admin review", "Approve, ask for changes or reject, always with feedback for changes."],
                ["Contribution record", "Approval writes the record to Gno.land and it joins the contributor's profile."],
              ].map(([t, b], i) => (
                <li key={t} className="grid grid-cols-[2.5rem_1fr] gap-3 border-t border-line py-4">
                  <span className="font-mono text-sm text-accent">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <p className="font-medium">{t}</p>
                    <p className="mt-1 text-ink/80">{b}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="min-w-0 lg:col-span-6 lg:col-start-7">
            <FragReview data={data} />
          </div>
        </div>
      </section>

      {/* Both sides, each with its own dashboard */}
      <section className="flex min-h-svh flex-col border-b max-sm:min-h-[200svh] border-line">
        <div className="wrap flex flex-1 flex-col justify-center py-12 sm:py-20">
          <h2 className="max-w-3xl text-3xl font-medium tracking-tight sm:text-5xl">OpenTask for contributors and for projects.</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <Feature
              title="Contributor dashboard"
              body="Set up a profile, hold up to three opportunities at a time, attach evidence and resubmit after feedback until it is approved."
            >
              <FragSaysProven data={data} />
            </Feature>
            <Feature
              title="Project dashboard"
              body="Register a project with its logo, links and admins, publish opportunities, and work through the review and applicant queues."
            >
              <FragQueue data={data} />
            </Feature>
          </div>
        </div>
      </section>

      {/* Live opportunities: the product's own cards */}
      <section className="flex min-h-svh flex-col border-b max-sm:min-h-[200svh] border-line bg-surface/50">
        <div className="wrap flex flex-1 flex-col justify-center py-12 sm:py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-3xl font-medium tracking-tight sm:text-5xl">Open opportunities on OpenTask.</h2>
              <p className="mt-4 flex flex-wrap items-center gap-5">
                {MVP_CATEGORIES.map((c) => (
                  <Link key={c} href={`/discover?category=${c}`} className="inline-flex min-h-11 items-center hover:opacity-80">
                    <CategoryTag category={c} />
                  </Link>
                ))}
              </p>
            </div>
            <Link href="/discover" className="link inline-flex min-h-11 items-center text-muted">
              See every opportunity
            </Link>
          </div>
          <div data-ui className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3 max-sm:[&>*:nth-child(n+4)]:hidden">
            {data
              ? [...open, ...data.tasks.filter((t) => t.status !== "open" && t.status !== "approved")].slice(0, 6).map((t) => (
                  <OpportunityCard key={t.id} task={t} project={data.projects[t.projectId]} />
                ))
              : [0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-56" />)}
          </div>
        </div>
      </section>

      {/* Why Gno.land */}
      <section className="flex min-h-svh flex-col border-b max-sm:min-h-[200svh] border-line">
        <div className="wrap flex flex-1 flex-col justify-center py-12 sm:py-20">
          <h2 className="max-w-3xl text-3xl font-medium tracking-tight sm:text-5xl">Why OpenTask records live on Gno.land.</h2>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            The chain holds projects, decisions and approved records. Evidence stays where it is hosted; no personal details go on-chain.
          </p>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            <Why
              title="No self-verification on Gno.land"
              body="The rule lives in the contract code. Even an admin who took a task cannot approve it."
              code={`if who == t.Contributor {\n  panic("you cannot verify your own work")\n}`}
            />
            <Why
              title="Record pages on Gno.land"
              body="Each contribution, project and profile has a public page. Every record here links to one."
              code={`Render("c/3")\n# Verified contribution #3\n- Approved by: g1…\n## Evidence`}
            />
            <Why
              title="Profile API for Gno.land contracts"
              body="Any contract can call GetProfile, so a DAO or grant program can build on proven work."
              code={`p := opentask.GetProfile(addr)\n// {"provenSkills":{"go":3},\n//  "categories":{"design":1}}`}
            />
          </div>
          <div className="mt-8">
            <Proof sub="" label="See the board on gnoweb" />
          </div>
        </div>
      </section>

    </>
  );
}

// The page's dealt moment, counter-rolls: the proof figures roll once like an odometer when they
// come on screen. The kit's loader (public/assets/moments) is mounted here, once the real figures exist.
function ProofFigures({ figures }: { figures: [number, string][] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const url = "/assets/moments/moments.js";
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url).then((m) => m.mountAll(document)).catch(() => {});
  }, []);
  return (
    <div ref={ref} data-moment="counter-rolls" className="grid grid-cols-3 gap-6 border-t border-line pt-6">
      {figures.map(([n, label]) => (
        <div key={label}>
          <p className="t-stat font-mono text-3xl font-medium tabular-nums">{n}</p>
          <p className="mt-1 text-sm text-muted">{label}</p>
        </div>
      ))}
    </div>
  );
}

function Feature({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="card flex flex-col overflow-hidden">
      <div data-ui className="min-h-52 border-b border-line bg-bg/70 p-5">
        {children}
      </div>
      <div className="p-6">
        <h3 className="text-lg font-medium">{title}</h3>
        <p className="mt-2 text-ink/80">{body}</p>
      </div>
    </div>
  );
}

function FragDiscover({ data }: { data: Snapshot | null }) {
  const open = data?.tasks.filter((t) => t.status === "open").slice(0, 3) ?? [];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {["All", "Development", "Design", "Writing"].map((c, i) => (
          <span key={c} className={`rounded-md border px-2.5 py-1 text-xs ${i === 0 ? "border-muted/50 bg-raised text-ink" : "border-line text-muted"}`}>{c}</span>
        ))}
      </div>
      {open.map((t) => (
        <div key={t.id} className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-3 py-2">
          <span className="min-w-0">
            <span className="block truncate text-sm">{t.title}</span>
            <CategoryTag category={t.category} />
          </span>
          <span className="shrink-0 font-mono text-xs text-accent">{t.reward || "—"}</span>
        </div>
      ))}
    </div>
  );
}

function FragRecord({ data }: { data: Snapshot | null }) {
  const c = data?.contributions[0];
  if (!c || !data) return null;
  return (
    <div className="flex flex-col gap-2.5">
      <p className="inline-flex items-center gap-1.5 text-xs text-st-accepted"><ShieldIcon /> Verified contribution #{c.id}</p>
      <p className="text-sm font-medium">{c.title}</p>
      <ul className="flex flex-col gap-1">
        {c.evidence.map((e) => (
          <li key={e.url} className="truncate font-mono text-xs text-accent">{e.url.replace(/^https?:\/\//, "")}</li>
        ))}
      </ul>
      {c.feedback && <p className="border-l-2 border-accent/60 pl-2 text-xs text-ink/85">&ldquo;{c.feedback}&rdquo;</p>}
      <p className="text-xs text-muted">Approved by {data.profiles[c.approvedBy]?.handle || data.projects[c.projectId]?.name} admin</p>
    </div>
  );
}

function FragTalent({ data }: { data: Snapshot | null }) {
  const people = Object.values(data?.profiles ?? {}).filter((p) => p.contributions.length).slice(0, 3);
  return (
    <div className="flex flex-col gap-2">
      <span className="w-fit rounded-md border border-line bg-surface px-2.5 py-1 text-xs text-muted">Proven skill: any ▾</span>
      {people.map((p) => (
        <div key={p.address} className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2">
          <Avatar address={p.address} size="size-7" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm">@{p.handle}</span>
            <span className="block truncate font-mono text-[11px] text-muted">{Object.keys(p.provenSkills).slice(0, 3).join(" · ")}</span>
          </span>
          <span className="font-mono text-xs text-st-accepted">{p.contributions.length} verified</span>
        </div>
      ))}
    </div>
  );
}

function FragReview({ data }: { data: Snapshot | null }) {
  const t = data?.tasks.find((x) => x.status === "submitted");
  return (
    <div data-ui className="card overflow-hidden shadow-2xl shadow-black/50">
      <div className="flex items-center gap-2 border-b border-line bg-raised px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-line" />
        <span className="size-2.5 rounded-full bg-line" />
        <span className="size-2.5 rounded-full bg-line" />
        <span className="ml-3 truncate font-mono text-xs text-muted">opentask / opportunities / {t?.id ?? "…"}</span>
      </div>
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        {t && data ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-muted">{data.projects[t.projectId]?.name}</span>
              <StatusBadge status={t.status} />
            </div>
            <p className="text-xl font-medium">{t.title}</p>
            <div className="flex flex-wrap gap-1.5">{t.skills.map((s) => <SkillChip key={s} skill={s} />)}</div>
            <div className="rounded-md border border-line bg-bg/60 p-4">
              <p className="text-xs text-muted">Submitted by @{data.profiles[t.contributor]?.handle ?? "…"}, {fmtDate(t.submittedAt)}</p>
              {t.submissions.at(-1) && (
                <div className="mt-2">
                  <EvidenceList evidence={t.submissions.at(-1)!.evidence} />
                </div>
              )}
            </div>
            <div>
              <p className="label">Feedback for the contributor</p>
              <div className="h-16 rounded-md border border-line bg-bg" />
            </div>
            <span className="btn btn-primary w-full">Approve and verify</span>
            <div className="grid grid-cols-2 gap-2">
              <span className="btn btn-ghost">Request changes</span>
              <span className="btn btn-danger">Reject</span>
            </div>
          </>
        ) : (
          <Skeleton className="h-80" />
        )}
      </div>
    </div>
  );
}

function FragSaysProven({ data }: { data: Snapshot | null }) {
  const p = data?.profiles[ADDR.kofi];
  if (!p) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <p className="mb-2 text-xs text-muted">Says about themselves</p>
        <div className="flex flex-wrap gap-1.5">{p.skills.map((s) => <SkillChip key={s} skill={s} />)}</div>
      </div>
      <div>
        <p className="mb-2 inline-flex items-center gap-1.5 text-xs text-st-accepted"><ShieldIcon /> Proven by approved work</p>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(p.provenSkills).map(([s, n]) => <SkillChip key={s} skill={s} count={n} />)}
        </div>
      </div>
    </div>
  );
}

function FragQueue({ data }: { data: Snapshot | null }) {
  const queue = data?.tasks.filter((t) => t.status === "submitted" || (t.mode === "apply" && t.status === "open" && t.applicants)).slice(0, 3) ?? [];
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted">Review queue</p>
      {queue.map((t) => (
        <div key={t.id} className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-3 py-2">
          <span className="min-w-0 truncate text-sm">{t.title}</span>
          <span className="shrink-0 rounded-sm bg-accent px-2 py-0.5 text-xs font-medium text-accent-ink">{t.status === "submitted" ? "Review" : "Choose"}</span>
        </div>
      ))}
    </div>
  );
}

function Why({ title, body, code }: { title: string; body: string; code: string }) {
  return (
    <div className="card flex flex-col overflow-hidden">
      <pre data-ui className="overflow-x-auto border-b border-line bg-bg p-4 font-mono text-xs leading-relaxed text-accent/90">{code}</pre>
      <div className="p-6">
        <h3 className="font-medium">{title}</h3>
        <p className="mt-2 text-ink/80">{body}</p>
      </div>
    </div>
  );
}
