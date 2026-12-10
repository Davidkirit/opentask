"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { TaskCard } from "@/components/TaskCard";
import { Empty, PageHead, Skeleton } from "@/components/ui";
import { useOpenTask } from "@/lib/store";
import type { TaskStatus } from "@/lib/types";

const STATUSES: { v: "" | TaskStatus; label: string }[] = [
  { v: "", label: "All" },
  { v: "open", label: "Open" },
  { v: "claimed", label: "Claimed" },
  { v: "submitted", label: "In review" },
  { v: "rejected", label: "Changes requested" },
  { v: "accepted", label: "Accepted" },
];

export default function TasksPage() {
  const { data, error } = useOpenTask();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"" | TaskStatus>("open");
  const [skill, setSkill] = useState("");
  const [project, setProject] = useState("");

  const skills = useMemo(() => [...new Set(data?.tasks.flatMap((t) => t.skills) ?? [])].sort(), [data]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { "": data?.tasks.length ?? 0 };
    for (const t of data?.tasks ?? []) c[t.status] = (c[t.status] ?? 0) + 1;
    return c;
  }, [data]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data?.tasks ?? [])
      .filter((t) => !status || t.status === status)
      .filter((t) => !skill || t.skills.includes(skill))
      .filter((t) => project === "" || t.projectId === Number(project))
      .filter((t) => !needle || `${t.title} ${t.description} ${data?.projects[t.projectId]?.name}`.toLowerCase().includes(needle))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [data, q, status, skill, project]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <PageHead
        title="Task board"
        sub="Browse freely. You only need a wallet when you claim a task."
        action={
          <Link href="/dashboard" className="btn btn-ghost">
            Post a task
          </Link>
        }
      />

      <div className="mb-6 flex flex-col gap-3">
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter by status">
          {STATUSES.map((s) => (
            <button
              key={s.v}
              role="tab"
              aria-selected={status === s.v}
              onClick={() => setStatus(s.v)}
              className={`btn h-9 shrink-0 px-3 ${status === s.v ? "bg-raised text-ink border border-muted/50" : "border border-line text-muted hover:text-ink"}`}
            >
              {s.label}
              <span className="font-mono text-xs text-muted">{counts[s.v] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_12rem_12rem]">
          <label className="sr-only" htmlFor="q">Search tasks</label>
          <input id="q" className="field" placeholder="Search tasks and projects" value={q} onChange={(e) => setQ(e.target.value)} />
          <label className="sr-only" htmlFor="skill">Skill</label>
          <select id="skill" className="field" value={skill} onChange={(e) => setSkill(e.target.value)}>
            <option value="">Any skill</option>
            {skills.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="project">Project</label>
          <select id="project" className="field" value={project} onChange={(e) => setProject(e.target.value)}>
            <option value="">Any project</option>
            {data?.projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <Empty title="Couldn't reach the realm">{error}</Empty>}
      {!data && !error && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-52" />)}
        </div>
      )}
      {data && shown.length === 0 && (
        <Empty title={data.tasks.length ? "No tasks match these filters" : "No tasks yet"}>
          {data.tasks.length ? (
            <button className="link" onClick={() => { setQ(""); setSkill(""); setProject(""); setStatus(""); }}>
              Clear filters
            </button>
          ) : (
            <Link href="/dashboard" className="link">Post the first one</Link>
          )}
        </Empty>
      )}
      {data && shown.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((t) => <TaskCard key={t.id} task={t} project={data.projects[t.projectId]} />)}
        </div>
      )}
    </div>
  );
}
