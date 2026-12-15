"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ProfileStats, SkillMarks } from "@/components/Profile";
import { Who } from "@/components/Who";
import { Arrow, Empty, FolderTabs, PageHead, SkillChip, StatusBadge, categoryLabel } from "@/components/ui";
import type { Snapshot } from "@/lib/backend";
import { config } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { setMode } from "@/lib/mode";
import { DEMO_WALLETS, useOpenTask } from "@/lib/store";
import { ALL_CATEGORIES, MVP_CATEGORIES, type Project } from "@/lib/types";

type Tab = "contributor" | "projects";

export function Dashboard() {
  const { data, account, connect, connecting, profile, demo } = useOpenTask();
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const tab: Tab = params.get("tab") === "projects" ? "projects" : "contributor";

  if (!account)
    return (
      <>
        <PageHead title="Dashboard" sub={demo ? "Choose who to be. Each demo account starts at a different point in the work." : `Live on ${config.chainName}. Your wallet address is your account, and test GNOT is free.`} />
        <div className="wrap page-body">
          {demo ? (
            <ul data-tour="accounts" className="board">
              {DEMO_WALLETS.map((d) => (
                <li key={d.address}>
                  <button onClick={() => connect(d.address)} className="board-row grid w-full grid-cols-[minmax(0,1fr)_28px] items-center gap-x-8 gap-y-1 py-6 text-left md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_28px]">
                    <span className="name ink text-[length:var(--text-section)] font-medium leading-none tracking-[-0.04em] text-ink">{d.label}</span>
                    <span className="dim row-start-2 text-muted md:row-start-auto">{d.hint}</span>
                    <span className="go"><Arrow /></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <ul data-tour="accounts" className="board">
              {[
                { label: connecting ? "Connecting…" : "Connect Adena", hint: "Sign in with your wallet. Don't have Adena? This opens its website.", go: () => connect() },
                { label: "Get free test GNOT", hint: "Each transaction costs a little. Paste your address into the faucet.", href: config.faucet },
                { label: "Try the demo", hint: "No wallet. Sample people and projects, only in your browser.", go: () => setMode("demo") },
              ].map((r) => {
                const cls = "board-row grid w-full grid-cols-[minmax(0,1fr)_28px] items-center gap-x-8 gap-y-1 py-6 text-left md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_28px]";
                const body = (
                  <>
                    <span className="name ink text-[length:var(--text-section)] font-medium leading-none tracking-[-0.04em] text-ink">{r.label}</span>
                    <span className="dim row-start-2 text-muted md:row-start-auto">{r.hint}</span>
                    <span className="go"><Arrow /></span>
                  </>
                );
                return (
                  <li key={r.hint}>
                    {r.href ? <a href={r.href} target="_blank" rel="noopener" className={cls}>{body}</a> : <button onClick={r.go} disabled={connecting} className={cls}>{body}</button>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </>
    );

  return (
    <>
      <PageHead title={profile(account).handle || "Dashboard"} sub={<span className="measured break-all text-sm">{account}</span>} action={<Link href={`/u/${account}`} className="btn btn-line h-12 px-5">Your public profile <Arrow /></Link>}>
        <FolderTabs
          label="Dashboard" value={tab} onChange={(t) => router.replace(t === "contributor" ? path : `${path}?tab=${t}`, { scroll: false })}
          tabs={[{ v: "contributor" as Tab, label: "Your work" }, { v: "projects" as Tab, label: "Your projects" }]}
        />
      </PageHead>
      <div key={tab} className="wrap page-body is-foldered swap-in">
        {data && (tab === "contributor" ? <ContributorTab data={data} me={account} /> : <ProjectsTab data={data} me={account} />)}
      </div>
    </>
  );
}

/* ---------------- contributor ---------------- */

function ContributorTab({ data, me }: { data: Snapshot; me: string }) {
  const { profile } = useOpenTask();
  const p = profile(me);
  const mine = data.tasks.filter((t) => t.contributor === me && ["assigned", "submitted", "revision"].includes(t.status));
  const revisions = mine.filter((t) => t.status === "revision");
  const applied = data.tasks.flatMap((t) => t.applications.filter((a) => a.applicant === me).map((a) => ({ t, a })));

  return (
    <div className="grid gap-x-16 gap-y-16 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex min-w-0 flex-col gap-16">
        {!p.handle && (
          <div className="on-amber callout">
            <h2>Start with a handle.</h2>
            <p>It and your skills help projects pick you. Verified work is added for you.</p>
          </div>
        )}
        {revisions.map((t) => (
          <Link key={t.id} href={`/opportunities/${t.id}`} className="on-amber callout">
            <h2>Changes requested</h2>
            <p>{t.title}, for {data.projects[t.projectId]?.name}</p>
            <span className="btn btn-ink h-12 px-5">See the feedback <Arrow /></span>
          </Link>
        ))}

        <section>
          <h2 className="section-title">Active work</h2>
          {mine.length === 0 ? (
            <Empty title="Nothing in progress"><Link href="/discover" className="link">Find an opportunity</Link></Empty>
          ) : (
            <TaskList data={data} tasks={mine} />
          )}
          <p className="mt-4 text-sm text-muted">You hold {p.activeTasks} of 3 at a time.</p>
        </section>

        {applied.length > 0 && (
          <section>
            <h2 className="section-title">Applications</h2>
            <ul className="board">
              {applied.reverse().map(({ t, a }) => (
                <li key={`${t.id}-${a.createdAt}`}>
                  <Link href={`/opportunities/${t.id}`} className="board-row flex flex-col gap-1 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
                    <span className="name ink min-w-0 text-[length:var(--text-title)] font-medium leading-tight tracking-[-0.02em]">{t.title}</span>
                    <span className="dim shrink-0 text-sm text-muted">{a.status === "assigned" ? "Assigned to you" : a.status === "declined" ? "Not selected" : `Pending since ${fmtDate(a.createdAt)}`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className="section-title">Your record</h2>
          <ProfileStats profile={p} />
          <p className="mb-8 mt-6 text-muted">{p.submissions} submission{p.submissions === 1 ? "" : "s"}, {p.revisions} sent back for changes, {p.rejections} rejected.</p>
          <SkillMarks skills={p.provenSkills} limit={6} />
        </section>
      </div>
      <div className="lg:sticky lg:top-28 lg:self-start">
        <ProfileForm key={me} me={me} />
      </div>
    </div>
  );
}

function ProfileForm({ me }: { me: string }) {
  const { act, tx, profile, demo } = useOpenTask();
  const p = profile(me);
  const [f, setF] = useState({ handle: p.handle, headline: p.headline, skills: p.skills.join(", "), interests: p.interests.join(", ") });
  return (
    <form
      className="card panel flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        act("Save profile", "SetProfile", [f.handle.trim(), f.headline.trim(), f.skills, f.interests]);
      }}
    >
      <div>
        <h2 className="text-[length:var(--text-title)]">{p.handle ? "Your profile" : "Create your profile"}</h2>
        <p className="mt-1 text-xs text-muted">Public{demo ? "" : " and on-chain"}. Don&rsquo;t add an email, phone or real address.</p>
      </div>
      <div>
        <label className="label" htmlFor="handle">Handle</label>
        <input id="handle" className="field" required maxLength={32} placeholder="ada" value={f.handle} onChange={(e) => setF({ ...f, handle: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="headline">Headline ({f.headline.length}/120)</label>
        <input id="headline" className="field" maxLength={120} placeholder="Designer focused on accessible interfaces" value={f.headline} onChange={(e) => setF({ ...f, headline: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="skills">Skills, comma-separated</label>
        <input id="skills" className="field font-mono" placeholder="figma, css, accessibility" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="interests">Interests, comma-separated</label>
        <input id="interests" className="field" placeholder="developer tools, education" value={f.interests} onChange={(e) => setF({ ...f, interests: e.target.value })} />
      </div>
      <button className="btn btn-primary" disabled={tx.phase === "pending" || !f.handle.trim()}>Save profile</button>
    </form>
  );
}

/* ---------------- projects ---------------- */

function TaskList({ data, tasks }: { data: Snapshot; tasks: Snapshot["tasks"] }) {
  return (
    <ul className="board">
      {tasks.map((t) => (
        <li key={t.id}>
          <Link href={`/opportunities/${t.id}`} className="board-row flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
            <span className="name min-w-0">
              <span className="ink block text-[length:var(--text-title)] font-medium leading-tight tracking-[-0.02em]">{t.title}</span>
              <span className="dim mt-1 block text-sm text-muted">{data.projects[t.projectId]?.name}, {categoryLabel(t.category).toLowerCase()}</span>
            </span>
            <StatusBadge status={t.status} overdue={t.overdue} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ProjectsTab({ data, me }: { data: Snapshot; me: string }) {
  const mine = data.projects.filter((p) => p.admins.includes(me));
  const ids = new Set(mine.map((p) => p.id));
  const tasks = data.tasks.filter((t) => ids.has(t.projectId));
  const queue = tasks.filter((t) => t.status === "submitted" && t.contributor !== me);
  const applicants = tasks.filter((t) => t.status === "open" && t.mode === "apply" && t.applicants > 0);

  return (
    <div className="grid gap-x-16 gap-y-16 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex min-w-0 flex-col gap-16">
        <Queue title="Waiting for review" count={queue.length} empty="Submissions to your projects show up here." items={queue.map((t) => ({
          id: t.id, title: t.title, sub: <>{data.projects[t.projectId]?.name}, from <Who address={t.contributor} />, {fmtDate(t.submittedAt)}</>, cta: "Review",
        }))} />
        <Queue title="Waiting for a pick" count={applicants.length} empty="Opportunities that take applications show their applicants here." items={applicants.map((t) => ({
          id: t.id, title: t.title, sub: <>{data.projects[t.projectId]?.name}, {t.applicants} applicant{t.applicants === 1 ? "" : "s"}</>, cta: "Choose",
        }))} />

        <section>
          <h2 className="section-title">Projects you run</h2>
          {mine.length === 0 ? (
            <Empty title="You don't run a project yet">Register one here. It takes one transaction.</Empty>
          ) : (
            <div className="flex flex-col gap-14">
              {mine.map((p) => (
                <div key={p.id} className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <Link href={`/projects/${p.id}`} className="text-[length:var(--text-section)] font-medium leading-none tracking-[-0.04em] hover:text-accent">
                      {p.name}
                    </Link>
                    <span className="font-mono text-xs text-muted">{p.owner === me ? "owner" : "admin"}</span>
                  </div>
                  {tasks.some((t) => t.projectId === p.id) ? (
                    <TaskList data={data} tasks={tasks.filter((t) => t.projectId === p.id)} />
                  ) : (
                    <p className="border-y border-rule-2 py-6 text-muted">No opportunities yet. Publish the first one.</p>
                  )}
                  <ManageProject key={`${p.id}:${me}`} project={p} me={me} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
        {mine.length > 0 && <PublishForm projects={mine} />}
        <CreateProject />
      </div>
    </div>
  );
}

function Queue({ title, count, empty, items }: { title: string; count: number; empty: string; items: { id: number; title: string; sub: React.ReactNode; cta: string }[] }) {
  return (
    <section>
      <h2 className="section-title">{title}{count > 0 && <sup className="measured ml-2 text-lg text-cool">{count}</sup>}</h2>
      {items.length === 0 ? (
        <p className="border-y border-rule-2 py-6 text-muted">{empty}</p>
      ) : (
        <ul className="board">
          {items.map((i) => (
            <li key={i.id} className="flex flex-col gap-4 border-b border-rule-2 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
              <div className="min-w-0">
                <p className="text-[length:var(--text-title)] font-medium leading-tight tracking-[-0.02em]">{i.title}</p>
                <p className="mt-1 text-sm text-muted">{i.sub}</p>
              </div>
              <Link href={`/opportunities/${i.id}`} className="btn btn-primary h-12 shrink-0 px-5" aria-label={`${i.cta}: ${i.title}`}>{i.cta} <Arrow /></Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ManageProject({ project: p, me }: { project: Project; me: string }) {
  const { act, tx } = useOpenTask();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ description: p.description, logo: p.logoURL, links: p.links.join(", ") });
  const [admin, setAdmin] = useState("");
  const busy = tx.phase === "pending";
  const owner = p.owner === me;
  if (!open)
    return <button className="link self-start text-sm text-muted" onClick={() => setOpen(true)}>Edit project and admins</button>;
  return (
    <div className="card grid gap-6 p-5 md:grid-cols-2">
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); act("Update project", "UpdateProject", [String(p.id), f.description.trim(), f.logo.trim(), f.links]); }}>
        <h3 className="text-sm font-medium">Project profile</h3>
        <div>
          <label className="label" htmlFor={`d-${p.id}`}>Description</label>
          <textarea id={`d-${p.id}`} rows={2} className="field" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor={`l-${p.id}`}>Logo URL</label>
          <input id={`l-${p.id}`} className="field font-mono" placeholder="https://…/logo.png" value={f.logo} onChange={(e) => setF({ ...f, logo: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor={`k-${p.id}`}>Links, comma-separated</label>
          <input id={`k-${p.id}`} className="field font-mono" value={f.links} onChange={(e) => setF({ ...f, links: e.target.value })} />
        </div>
        <button className="btn btn-ghost" disabled={busy}>Save project</button>
      </form>
      <div className="flex flex-col gap-3">
        <h3 className="text-sm font-medium">Admins</h3>
        <ul className="flex flex-col gap-2 text-sm">
          {p.admins.map((a) => (
            <li key={a} className="flex items-center justify-between gap-2">
              <Who address={a} />
              {a === p.owner ? <span className="text-xs text-muted">owner</span> : owner && (
                <button className="link text-xs text-st-rejected" disabled={busy} onClick={() => act("Remove admin", "RemoveAdmin", [String(p.id), a])}>Remove</button>
              )}
            </li>
          ))}
        </ul>
        {owner ? (
          <form className="flex flex-col gap-2" onSubmit={async (e) => { e.preventDefault(); if (await act("Add admin", "AddAdmin", [String(p.id), admin.trim()])) setAdmin(""); }}>
            <label className="label" htmlFor={`a-${p.id}`}>Add an admin by address</label>
            <input id={`a-${p.id}`} className="field font-mono" placeholder="g1…" value={admin} onChange={(e) => setAdmin(e.target.value)} />
            <button className="btn btn-ghost" disabled={busy || !/^g1[0-9a-z]{38}$/.test(admin.trim())}>Add admin</button>
          </form>
        ) : (
          <p className="text-xs text-muted">Only the owner can change admins.</p>
        )}
      </div>
    </div>
  );
}

function CreateProject() {
  const { act, tx } = useOpenTask();
  const blank = { name: "", description: "", logo: "", links: "" };
  const [f, setF] = useState(blank);
  return (
    <form
      className="card panel flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await act("Register project", "CreateProject", [f.name.trim(), f.description.trim(), f.logo.trim(), f.links])) setF(blank);
      }}
    >
      <h2 className="text-[length:var(--text-title)]">Register a project</h2>
      <div>
        <label className="label" htmlFor="pname">Name</label>
        <input id="pname" className="field" required maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="pdesc">What it does</label>
        <textarea id="pdesc" rows={2} className="field" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="plogo">Logo URL (optional)</label>
        <input id="plogo" className="field font-mono" placeholder="https://…/logo.png" value={f.logo} onChange={(e) => setF({ ...f, logo: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="plinks">Links, comma-separated</label>
        <input id="plinks" className="field font-mono" placeholder="https://github.com/org/repo" value={f.links} onChange={(e) => setF({ ...f, links: e.target.value })} />
      </div>
      <p className="text-xs text-muted">You become its owner and first admin.</p>
      <button className="btn btn-ghost" disabled={tx.phase === "pending" || !f.name.trim()}>Register project</button>
    </form>
  );
}

function PublishForm({ projects }: { projects: Project[] }) {
  const { act, tx, data } = useOpenTask();
  const blank = { project: String(projects[0].id), title: "", description: "", category: "development", skills: "", requirements: "", instructions: "", reward: "", deadline: "", mode: "claim" };
  const [form, setF] = useState(blank);
  const f = projects.some((p) => String(p.id) === form.project) ? form : { ...form, project: blank.project };
  const skills = f.skills.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const deadline = f.deadline ? Math.floor(new Date(`${f.deadline}T23:59:59Z`).getTime() / 1000) : 0;
  const [minDate] = useState(() => new Date(Date.now() + 86400e3).toISOString().slice(0, 10));
  // The MVP offers three categories; others stay available once any project uses them.
  const used = new Set(data?.tasks.map((t) => t.category));
  const cats = ALL_CATEGORIES.filter((c) => (MVP_CATEGORIES as readonly string[]).includes(c) || used.has(c));

  return (
    <form
      className="card panel flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await act("Publish opportunity", "PublishTask", [
          f.project, f.title.trim(), f.description.trim(), f.category, skills.join(","), f.requirements.trim(), f.instructions.trim(), f.reward.trim(), String(deadline), f.mode,
        ]);
        if (ok) setF({ ...blank, project: f.project });
      }}
    >
      <h2 className="text-[length:var(--text-title)]">Publish an opportunity</h2>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="tproj">Project</label>
          <select id="tproj" className="field" value={f.project} onChange={(e) => setF({ ...f, project: e.target.value })}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="tcat">Category</label>
          <select id="tcat" className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {cats.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="ttitle">Title</label>
        <input id="ttitle" className="field" required maxLength={120} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="tdesc">Description</label>
        <textarea id="tdesc" rows={2} className="field" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="treq">Requirements and acceptance criteria</label>
        <textarea id="treq" rows={2} className="field" value={f.requirements} onChange={(e) => setF({ ...f, requirements: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="tins">How to submit</label>
        <input id="tins" className="field" placeholder="Open a PR and link it" value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="tskills">Skills, comma-separated</label>
        <input id="tskills" className="field font-mono" placeholder="go, testing" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} />
        {skills.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{skills.map((s) => <SkillChip key={s} skill={s} />)}</div>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="treward">Reward (optional)</label>
          <input id="treward" className="field font-mono" placeholder="200 GNOT" value={f.reward} onChange={(e) => setF({ ...f, reward: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="tdeadline">Deadline</label>
          <input id="tdeadline" type="date" min={minDate} className="field" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} />
        </div>
      </div>
      <fieldset>
        <legend className="label">How contributors take it</legend>
        <div className="switch w-full rounded-md border border-rule-2 bg-paper-3 p-1" data-at={f.mode === "apply" ? 1 : 0}>
          {[["claim", "First to claim"], ["apply", "You pick"]].map(([v, l]) => (
            <label key={v} className={`relative flex h-10 cursor-pointer items-center justify-center rounded-sm text-sm font-medium transition-colors has-[:focus-visible]:outline-2 ${f.mode === v ? "text-accent-ink" : "text-muted hover:text-ink"}`}>
              <input type="radio" name="mode" value={v} className="sr-only" checked={f.mode === v} onChange={() => setF({ ...f, mode: v })} />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <button className="btn btn-primary" disabled={tx.phase === "pending" || !f.title.trim()}>Publish opportunity</button>
    </form>
  );
}
