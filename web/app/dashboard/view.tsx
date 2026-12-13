"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { WalletButton } from "@/components/Nav";
import { ProfileStats, SkillBars } from "@/components/Profile";
import { Who } from "@/components/Who";
import { CategoryTag, Empty, PageHead, ProjectLogo, SkillChip, StatusBadge, categoryLabel } from "@/components/ui";
import type { Snapshot } from "@/lib/backend";
import { config } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { useOpenTask } from "@/lib/store";
import { ALL_CATEGORIES, MVP_CATEGORIES, type Project } from "@/lib/types";

type Tab = "contributor" | "projects";

export function Dashboard() {
  const { data, account } = useOpenTask();
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const tab: Tab = params.get("tab") === "projects" ? "projects" : "contributor";

  if (!account)
    return (
      <div className="wrap py-12">
        <PageHead title="Dashboard" sub="Your contributor profile and reputation, and the projects you run." />
        <div className="card flex max-w-md flex-col gap-4 p-6">
          <p className="text-muted">
            {config.source === "mock"
              ? "Pick a demo account. “A newcomer” starts from nothing; “Realmkit admin” has a submission to review."
              : "Connect Adena. Your address is your account: no email, no password."}
          </p>
          <WalletButton full />
        </div>
      </div>
    );

  return (
    <div className="wrap py-12">
      <PageHead title="Dashboard" sub={`Signed in as ${account}`} />
      <div className="mb-8 flex gap-1.5 border-b border-line" role="tablist" aria-label="Dashboard">
        {(["contributor", "projects"] as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => router.replace(t === "contributor" ? path : `${path}?tab=${t}`, { scroll: false })}
            className={`-mb-px h-11 border-b-2 px-4 text-sm font-medium ${tab === t ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t === "contributor" ? "As a contributor" : "My projects"}
          </button>
        ))}
      </div>
      {data && (tab === "contributor" ? <ContributorTab data={data} me={account} /> : <ProjectsTab data={data} me={account} />)}
    </div>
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
    <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <div className="flex min-w-0 flex-col gap-10">
        {!p.handle && (
          <div className="card border-accent/50 p-5">
            <h2 className="text-lg font-medium">Set up your profile first</h2>
            <p className="mt-1 text-sm text-muted">A handle and your skills help projects pick you. Your verified work is added automatically.</p>
          </div>
        )}
        {revisions.length > 0 && (
          <div className="card border-st-claimed/50 p-5">
            <h2 className="text-lg font-medium">Changes requested on {revisions.length === 1 ? "one submission" : `${revisions.length} submissions`}</h2>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {revisions.map((t) => <li key={t.id}><Link href={`/opportunities/${t.id}`} className="link">{t.title}</Link></li>)}
            </ul>
          </div>
        )}

        <section>
          <h2 className="mb-4 text-xl font-medium">Reputation</h2>
          <ProfileStats profile={p} />
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="card p-5">
              <h3 className="mb-4 text-sm font-medium">Proven skills</h3>
              <SkillBars skills={p.provenSkills} limit={6} />
            </div>
            <div className="card flex flex-col gap-3 p-5 text-sm">
              <h3 className="text-lg font-medium">Track record</h3>
              <Line k="Submissions" v={p.submissions} />
              <Line k="Revisions requested" v={p.revisions} />
              <Line k="Rejected" v={p.rejections} />
              <Line k="Active now" v={`${p.activeTasks} / 3`} />
              <Link href={`/u/${me}`} className="link mt-auto text-accent">Open my public profile</Link>
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-xl font-medium">Active work</h2>
          {mine.length === 0 ? (
            <Empty title="Nothing in progress"><Link href="/discover" className="link">Find an opportunity</Link></Empty>
          ) : (
            <TaskList data={data} tasks={mine} />
          )}
        </section>

        <section>
          <h2 className="mb-4 text-xl font-medium">Applications</h2>
          {applied.length === 0 ? (
            <p className="text-sm text-muted">Opportunities marked “apply” let admins choose. Your applications show here.</p>
          ) : (
            <ul className="card divide-y divide-line">
              {applied.reverse().map(({ t, a }) => (
                <li key={`${t.id}-${a.createdAt}`}>
                  <Link href={`/opportunities/${t.id}`} className="flex flex-col gap-1 px-4 py-3 text-sm hover:bg-raised sm:flex-row sm:items-center sm:justify-between">
                    <span className="min-w-0 truncate">{t.title} <span className="text-muted">· {data.projects[t.projectId]?.name}</span></span>
                    <span className={`shrink-0 text-xs ${a.status === "assigned" ? "text-st-accepted" : a.status === "declined" ? "text-muted" : "text-st-submitted"}`}>
                      {a.status === "assigned" ? "Assigned to you" : a.status === "declined" ? "Not selected" : `Pending since ${fmtDate(a.createdAt)}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <ProfileForm key={me} me={me} />
      </div>
    </div>
  );
}

function Line({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex justify-between"><span className="text-muted">{k}</span><span className="font-mono">{v}</span></div>;
}

function ProfileForm({ me }: { me: string }) {
  const { act, tx, profile } = useOpenTask();
  const p = profile(me);
  const [f, setF] = useState({ handle: p.handle, headline: p.headline, skills: p.skills.join(", "), interests: p.interests.join(", ") });
  return (
    <form
      className="card flex flex-col gap-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        act("Save profile", "SetProfile", [f.handle.trim(), f.headline.trim(), f.skills, f.interests]);
      }}
    >
      <div>
        <h2 className="text-lg font-medium">{p.handle ? "Your profile" : "Create your profile"}</h2>
        <p className="mt-1 text-xs text-muted">Public{config.source === "chain" ? " and on-chain" : ""}. Don&rsquo;t add an email, phone or real address.</p>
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
    <ul className="card divide-y divide-line">
      {tasks.map((t) => (
        <li key={t.id}>
          <Link href={`/opportunities/${t.id}`} className="flex flex-col gap-2 px-4 py-3 text-sm hover:bg-raised sm:flex-row sm:items-center sm:justify-between">
            <span className="min-w-0">
              <span className="block truncate">{t.title}</span>
              <span className="text-xs text-muted">{data.projects[t.projectId]?.name} · {categoryLabel(t.category)}</span>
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
    <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <div className="flex min-w-0 flex-col gap-10">
        <Queue title="Review queue" count={queue.length} empty="Submissions to your projects show up here." items={queue.map((t) => ({
          id: t.id, title: t.title, sub: <>{data.projects[t.projectId]?.name} · by <Who address={t.contributor} className="text-xs" /> · {fmtDate(t.submittedAt)}</>, cta: "Review",
        }))} />
        <Queue title="Applicants waiting" count={applicants.length} empty="Opportunities that take applications show their applicants here." items={applicants.map((t) => ({
          id: t.id, title: t.title, sub: <>{data.projects[t.projectId]?.name} · {t.applicants} applicant{t.applicants === 1 ? "" : "s"}</>, cta: "Choose",
        }))} />

        <section>
          <h2 className="mb-4 text-xl font-medium">Projects you admin</h2>
          {mine.length === 0 ? (
            <Empty title="You don't run a project yet">Register one on the right. It takes one transaction.</Empty>
          ) : (
            <div className="flex flex-col gap-6">
              {mine.map((p) => (
                <div key={p.id} className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <Link href={`/projects/${p.id}`} className="flex items-center gap-3 font-medium hover:text-accent">
                      <ProjectLogo name={p.name} url={p.logoURL} size="size-8" /> {p.name}
                    </Link>
                    <span className="font-mono text-xs text-muted">{p.owner === me ? "owner" : "admin"}</span>
                  </div>
                  {tasks.some((t) => t.projectId === p.id) ? (
                    <TaskList data={data} tasks={tasks.filter((t) => t.projectId === p.id)} />
                  ) : (
                    <p className="card px-4 py-6 text-sm text-muted">No opportunities yet. Publish the first one.</p>
                  )}
                  <ManageProject key={`${p.id}:${me}`} project={p} me={me} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
        {mine.length > 0 && <PublishForm projects={mine} />}
        <CreateProject />
      </div>
    </div>
  );
}

function Queue({ title, count, empty, items }: { title: string; count: number; empty: string; items: { id: number; title: string; sub: React.ReactNode; cta: string }[] }) {
  return (
    <section>
      <h2 className="mb-4 flex items-center gap-3 text-xl font-medium">
        {title} <span className="rounded-sm bg-st-submitted/15 px-2 font-mono text-sm text-st-submitted">{count}</span>
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((i) => (
            <li key={i.id}>
              <Link href={`/opportunities/${i.id}`} className="card-link flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-medium">{i.title}</p>
                  <p className="mt-1 text-xs text-muted">{i.sub}</p>
                </div>
                <span className="btn btn-primary h-9 shrink-0">{i.cta}</span>
              </Link>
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
      className="card flex flex-col gap-4 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await act("Register project", "CreateProject", [f.name.trim(), f.description.trim(), f.logo.trim(), f.links])) setF(blank);
      }}
    >
      <h2 className="text-lg font-medium">Register a project</h2>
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
      className="card flex flex-col gap-4 border-accent/40 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await act("Publish opportunity", "PublishTask", [
          f.project, f.title.trim(), f.description.trim(), f.category, skills.join(","), f.requirements.trim(), f.instructions.trim(), f.reward.trim(), String(deadline), f.mode,
        ]);
        if (ok) setF({ ...blank, project: f.project });
      }}
    >
      <h2 className="text-lg font-medium">Publish an opportunity</h2>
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
        <div className="grid grid-cols-2 gap-2">
          {[["claim", "First to claim"], ["apply", "Applications"]].map(([v, l]) => (
            <label key={v} className={`flex h-11 cursor-pointer items-center justify-center rounded-md border text-sm ${f.mode === v ? "border-accent text-ink" : "border-line text-muted"}`}>
              <input type="radio" name="mode" value={v} className="sr-only" checked={f.mode === v} onChange={() => setF({ ...f, mode: v })} />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="flex items-center gap-2 text-xs text-muted"><CategoryTag category={f.category} /> opportunity in {projects.find((p) => String(p.id) === f.project)?.name}</p>
      <button className="btn btn-primary" disabled={tx.phase === "pending" || !f.title.trim()}>Publish opportunity</button>
    </form>
  );
}
