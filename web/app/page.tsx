"use client";

import Link from "next/link";
import { ProfileStats, SkillBars } from "@/components/Profile";
import { TaskCard } from "@/components/TaskCard";
import { Avatar, Mark, Proof, ShieldIcon, Skeleton } from "@/components/ui";
import { shortAddr } from "@/lib/format";
import { ADDR } from "@/lib/mock";
import { config } from "@/lib/config";
import { useOpenTask } from "@/lib/store";

export default function Home() {
  const { data, profile } = useOpenTask();
  const contributors = data ? Object.values(data.profiles).sort((a, b) => b.accepted - a.accepted) : [];
  const star = contributors[0] ?? profile(ADDR.ada);
  const accepted = data?.tasks.filter((t) => t.status === "accepted").length ?? 0;
  const open = data?.tasks.filter((t) => t.status === "open") ?? [];

  return (
    <>
      {/* Hero: the product itself, a contributor profile built from reviewed work */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(60rem 30rem at 85% -10%, rgba(90,185,252,0.16), transparent 60%), radial-gradient(40rem 20rem at 0% 110%, rgba(90,185,252,0.07), transparent 60%)",
          }}
          aria-hidden
        />
        <div className="relative mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-20">
          <div className="hero-enter flex min-w-0 flex-col gap-7">
            <p className="inline-flex w-fit max-w-full items-start gap-2 rounded-sm border border-line bg-surface px-2.5 py-1 font-mono text-xs text-muted">
              <span className={`size-1.5 rounded-full ${config.source === "mock" ? "bg-st-claimed" : "bg-st-accepted"}`} aria-hidden />
              {config.source === "mock" ? "Demo data · connect a Gno.land node for live records" : "Live on Gno.land"}
            </p>
            <h1 className="text-4xl font-medium leading-[1.05] tracking-[-0.04em] sm:text-6xl">
              Open-source tasks that build a reputation you own.
            </h1>
            <p className="max-w-xl text-lg text-muted">
              Projects post tasks. Contributors ship the work. Every accepted contribution is written to a Gno.land realm, so your
              record is proof anyone can check, not a list of skills you typed in.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/tasks" className="btn btn-primary h-12 px-6 text-base">
                Find a task
              </Link>
              <Link href="/dashboard" className="btn btn-ghost h-12 px-6 text-base">
                Post a task
              </Link>
            </div>
            <p className="font-mono text-sm text-muted">
              {data ? (
                <>
                  <span className="text-ink">{accepted}</span> accepted contributions ·{" "}
                  <span className="text-ink">{data.projects.length}</span> projects ·{" "}
                  <span className="text-ink">{open.length}</span> open tasks
                </>
              ) : (
                "Loading the realm…"
              )}
            </p>
          </div>

          <div className="hero-enter min-w-0 [animation-delay:120ms]">
            <div className="card overflow-hidden shadow-2xl shadow-black/60">
              <div className="flex items-center gap-2 border-b border-line bg-raised px-4 py-2.5">
                <span className="size-2.5 rounded-full bg-line" />
                <span className="size-2.5 rounded-full bg-line" />
                <span className="size-2.5 rounded-full bg-line" />
                <span className="ml-3 truncate font-mono text-xs text-muted">opentask / u / {shortAddr(star.address)}</span>
              </div>
              <div className="flex flex-col gap-5 p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <Avatar address={star.address} />
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm" title={star.address}>{star.address}</p>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-st-accepted">
                      <ShieldIcon /> {star.accepted} accepted contributions{config.source === "mock" ? "" : ", verified on-chain"}
                    </p>
                  </div>
                </div>
                {data ? <ProfileStats profile={star} compact /> : <Skeleton className="h-40" />}
                <div>
                  <p className="mb-3 text-xs font-medium text-muted">Skills proven by accepted work</p>
                  {data ? <SkillBars skills={star.skills} limit={4} /> : <Skeleton className="h-24" />}
                </div>
                {star.endorsements[0] && (
                  <blockquote className="border-l-2 border-accent pl-3 text-sm text-ink/85">
                    &ldquo;{star.endorsements[0].note}&rdquo;
                    <footer className="mt-1 font-mono text-xs text-muted">maintainer {shortAddr(star.endorsements[0].from)}</footer>
                  </blockquote>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <h2 className="max-w-2xl text-3xl font-medium tracking-tight sm:text-4xl">One task, two sides, one shared record.</h2>
          <p className="mt-3 max-w-2xl text-muted">The realm enforces each step, so nobody can skip review or award themselves reputation.</p>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            <Steps
              title="For projects"
              steps={[
                "Create a project and link its repository",
                "Publish tasks with skills, a reward and a deadline",
                "Watch the review queue as work comes in",
                "Accept, or request changes with feedback",
                "Endorse great work on the contributor's profile",
              ]}
            />
            <Steps
              title="For contributors"
              steps={[
                "Browse open tasks without a wallet",
                "Claim one that matches your skills",
                "Open a PR and submit its link",
                "Get reviewed by the maintainer",
                "Accepted work joins your on-chain profile",
              ]}
            />
          </div>
        </div>
      </section>

      {/* Why Gno.land */}
      <section className="border-b border-line bg-surface/50">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <h2 className="max-w-2xl text-3xl font-medium tracking-tight sm:text-4xl">Why the reputation lives on Gno.land.</h2>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            <Why
              title="Readable rules"
              body="The whole system is one Go-like realm. Anyone can read exactly how a contribution counts toward a profile."
              code={`func Review(cur realm, taskID int,\n    accept bool, feedback string) {\n  if maintainer != cur.Previous().Address() {\n    panic("only the maintainer can review")\n  }`}
            />
            <Why
              title="Pages that verify themselves"
              body="The realm renders its own pages for every task and profile. Every number on this site links to one."
              code={`Render("u/g1…")\n# Contributor g1…\n- Accepted contributions: 3\n- Projects contributed to: 2`}
            />
            <Why
              title="Reputation other apps can read"
              body="Any realm can call GetProfile and trust the answer. A DAO can gate membership on proven work, not claims."
              code={`import ot "gno.land/r/…/opentask"\n\np := ot.GetProfile(addr)\n// {"accepted":3,"skills":{…}}`}
            />
          </div>
        </div>
      </section>

      {/* Open tasks */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-3xl font-medium tracking-tight sm:text-4xl">Open tasks right now.</h2>
            <Link href="/tasks" className="link text-sm text-muted">
              See the full task board
            </Link>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {data
              ? open.slice(0, 3).map((t) => <TaskCard key={t.id} task={t} project={data.projects[t.projectId]} />)
              : [0, 1, 2].map((i) => <Skeleton key={i} className="h-52" />)}
          </div>
          <div className="mt-6">
            <Proof sub="" label="See the live task board on gnoweb" />
          </div>
        </div>
      </section>

      {/* Close */}
      <section>
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-5 py-28">
          <Mark className="size-12" />
          <h2 className="max-w-3xl text-4xl font-medium tracking-[-0.04em] sm:text-6xl">Your next pull request could be your proof.</h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/tasks" className="btn btn-primary h-12 px-6 text-base">
              Claim your first task
            </Link>
            <Link href="/dashboard" className="btn btn-ghost h-12 px-6 text-base">
              Create a project
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function Steps({ title, steps }: { title: string; steps: string[] }) {
  return (
    <div className="card p-6 sm:p-8">
      <h3 className="text-lg font-medium">{title}</h3>
      <ol className="mt-6 flex flex-col gap-4">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-4">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-raised font-mono text-xs text-accent">{i + 1}</span>
            <span className="pt-0.5 text-ink/90">{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Why({ title, body, code }: { title: string; body: string; code: string }) {
  return (
    <div className="card flex flex-col overflow-hidden">
      <pre className="overflow-x-auto border-b border-line bg-bg p-4 font-mono text-xs leading-relaxed text-accent/90">{code}</pre>
      <div className="p-6">
        <h3 className="font-medium">{title}</h3>
        <p className="mt-2 text-sm text-muted">{body}</p>
      </div>
    </div>
  );
}
