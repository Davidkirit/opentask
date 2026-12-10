"use client";

import Link from "next/link";
import { useState } from "react";
import { WalletButton } from "@/components/Nav";
import { Addr, Empty, PageHead, SkillChip, StatusBadge } from "@/components/ui";
import { config } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { useOpenTask } from "@/lib/store";

export default function Dashboard() {
  const { data, account } = useOpenTask();

  if (!account)
    return (
      <div className="mx-auto max-w-6xl px-5 py-12">
        <PageHead title="Maintainer dashboard" sub="Create a project, publish tasks and review what contributors send in." />
        <div className="card flex max-w-md flex-col gap-4 p-6">
          <p className="text-muted">
            {config.source === "mock"
              ? "Pick a demo account. The “Realmkit maintainer” has a submission waiting for review."
              : "Connect Adena. Your address becomes the maintainer of the projects you create."}
          </p>
          <WalletButton full />
        </div>
      </div>
    );

  const mine = data?.projects.filter((p) => p.maintainer === account) ?? [];
  const ids = new Set(mine.map((p) => p.id));
  const tasks = data?.tasks.filter((t) => ids.has(t.projectId)) ?? [];
  const queue = tasks.filter((t) => t.status === "submitted");
  const toEndorse = tasks.filter((t) => t.status === "accepted" && !t.endorsed);

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <PageHead title="Maintainer dashboard" sub={`Signed in as ${account}`} />

      <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-10">
          <section>
            <h2 className="mb-4 flex items-center gap-3 text-xl font-medium">
              Review queue <span className="rounded-sm bg-st-submitted/15 px-2 font-mono text-sm text-st-submitted">{queue.length}</span>
            </h2>
            {queue.length === 0 ? (
              <Empty title="Nothing waiting for review">Submissions to your projects show up here.</Empty>
            ) : (
              <ul className="flex flex-col gap-3">
                {queue.map((t) => (
                  <li key={t.id}>
                    <Link href={`/tasks/${t.id}`} className="card-link flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{t.title}</p>
                        <p className="mt-1 text-xs text-muted">
                          {data?.projects[t.projectId]?.name} · submitted {fmtDate(t.submittedAt)}
                        </p>
                      </div>
                      <span className="btn btn-primary h-9 shrink-0">Review</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {toEndorse.length > 0 && (
              <p className="mt-4 text-sm text-muted">
                {toEndorse.length} accepted {toEndorse.length === 1 ? "task" : "tasks"} without an endorsement yet:{" "}
                {toEndorse.map((t, i) => (
                  <span key={t.id}>
                    {i > 0 && ", "}
                    <Link className="link text-ink" href={`/tasks/${t.id}`}>#{t.id}</Link>
                  </span>
                ))}
              </p>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-medium">Your projects</h2>
            {mine.length === 0 ? (
              <Empty title="You don't maintain a project yet">Create one on the right. It takes one transaction.</Empty>
            ) : (
              <div className="flex flex-col gap-6">
                {mine.map((p) => {
                  const ts = tasks.filter((t) => t.projectId === p.id);
                  return (
                    <div key={p.id} className="card overflow-hidden">
                      <div className="flex items-center justify-between border-b border-line px-4 py-3">
                        <Link href={`/projects/${p.id}`} className="link font-medium">{p.name}</Link>
                        <span className="font-mono text-xs text-muted">{ts.length} tasks</span>
                      </div>
                      {ts.length === 0 ? (
                        <p className="px-4 py-6 text-sm text-muted">No tasks yet. Publish the first one.</p>
                      ) : (
                        <ul className="divide-y divide-line">
                          {ts.map((t) => (
                            <li key={t.id}>
                              <Link href={`/tasks/${t.id}`} className="flex flex-col gap-2 px-4 py-3 text-sm hover:bg-raised sm:flex-row sm:items-center sm:justify-between">
                                <span className="min-w-0 truncate">{t.title}</span>
                                <span className="flex shrink-0 items-center gap-3">
                                  {t.contributor && <span className="font-mono text-xs text-muted"><Addr address={t.contributor} className="text-xs" /></span>}
                                  <StatusBadge status={t.status} overdue={t.overdue} />
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
          {mine.length > 0 && <PublishTask projects={mine} />}
          <CreateProject />
        </div>
      </div>
    </div>
  );
}

function CreateProject() {
  const { act, tx } = useOpenTask();
  const [f, setF] = useState({ name: "", description: "", repo: "" });
  return (
    <form
      className="card flex flex-col gap-4 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await act("Create project", "CreateProject", [f.name.trim(), f.description.trim(), f.repo.trim()])) setF({ name: "", description: "", repo: "" });
      }}
    >
      <h2 className="font-medium">Create a project</h2>
      <div>
        <label className="label" htmlFor="pname">Name</label>
        <input id="pname" className="field" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="pdesc">What it does</label>
        <textarea id="pdesc" rows={2} className="field" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="prepo">Repository URL</label>
        <input id="prepo" className="field font-mono" placeholder="https://github.com/org/repo" value={f.repo} onChange={(e) => setF({ ...f, repo: e.target.value })} />
      </div>
      <button className="btn btn-ghost" disabled={tx.phase === "pending" || !f.name.trim()}>Create project</button>
    </form>
  );
}

function PublishTask({ projects }: { projects: { id: number; name: string }[] }) {
  const { act, tx } = useOpenTask();
  const blank = { project: String(projects[0].id), title: "", description: "", skills: "", reward: "", deadline: "" };
  const [form, setF] = useState(blank);
  // A project created after this form mounted stays valid; a stale choice falls back to the first.
  const f = projects.some((p) => String(p.id) === form.project) ? form : { ...form, project: blank.project };
  const skills = f.skills.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const deadline = f.deadline ? Math.floor(new Date(`${f.deadline}T23:59:59Z`).getTime() / 1000) : 0;
  const [minDate] = useState(() => new Date(Date.now() + 86400e3).toISOString().slice(0, 10));

  return (
    <form
      className="card flex flex-col gap-4 border-accent/40 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await act("Publish task", "PublishTask", [f.project, f.title.trim(), f.description.trim(), skills.join(","), f.reward.trim(), String(deadline)]);
        if (ok) setF({ ...blank, project: f.project });
      }}
    >
      <h2 className="font-medium">Publish a task</h2>
      <div>
        <label className="label" htmlFor="tproj">Project</label>
        <select id="tproj" className="field" value={f.project} onChange={(e) => setF({ ...f, project: e.target.value })}>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="ttitle">Title</label>
        <input id="ttitle" className="field" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="tdesc">Requirements</label>
        <textarea id="tdesc" rows={3} className="field" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="tskills">Skills, comma-separated</label>
        <input id="tskills" className="field font-mono" placeholder="go, testing" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} />
        {skills.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{skills.map((s) => <SkillChip key={s} skill={s} />)}</div>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="treward">Reward</label>
          <input id="treward" className="field font-mono" placeholder="200 GNOT" value={f.reward} onChange={(e) => setF({ ...f, reward: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="tdeadline">Deadline</label>
          <input id="tdeadline" type="date" min={minDate} className="field" value={f.deadline} onChange={(e) => setF({ ...f, deadline: e.target.value })} />
        </div>
      </div>
      <button className="btn btn-primary" disabled={tx.phase === "pending" || !f.title.trim()}>Publish task</button>
    </form>
  );
}
