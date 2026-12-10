"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { TaskCard } from "@/components/TaskCard";
import { Addr, Empty, Proof, Skeleton } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { useOpenTask } from "@/lib/store";

export function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { data, account } = useOpenTask();
  const p = data?.projects[Number(id)];
  if (!data) return <div className="mx-auto max-w-6xl px-5 py-12"><Skeleton className="h-48" /></div>;
  if (!p)
    return (
      <div className="mx-auto max-w-6xl px-5 py-12">
        <Empty title="Project not found"><Link href="/projects" className="link">All projects</Link></Empty>
      </div>
    );
  const ts = data.tasks.filter((t) => t.projectId === p.id).sort((a, b) => b.createdAt - a.createdAt);
  const contributors = [...new Set(ts.filter((t) => t.status === "accepted").map((t) => t.contributor))];
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <Link href="/projects" className="link text-sm text-muted">← Projects</Link>
      <div className="mt-6 flex flex-col gap-6 border-b border-line pb-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-medium tracking-tight">{p.name}</h1>
          <p className="mt-3 text-lg text-muted">{p.description}</p>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <span className="text-muted">Maintainer <Addr address={p.maintainer} /></span>
            <span className="text-muted">Since {fmtDate(p.createdAt)}</span>
            {p.repoURL && <a className="link" href={p.repoURL} target="_blank" rel="noopener">Repository</a>}
            <Proof sub={`p/${p.id}`} />
          </div>
        </div>
        {account === p.maintainer && <Link href="/dashboard" className="btn btn-primary">Publish a task</Link>}
      </div>
      {contributors.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted">Verified contributors</span>
          {contributors.map((c) => <Addr key={c} address={c} />)}
        </div>
      )}
      <h2 className="mb-5 mt-10 text-xl font-medium">Tasks</h2>
      {ts.length === 0 ? (
        <Empty title="No tasks yet">The maintainer hasn&rsquo;t published any tasks.</Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{ts.map((t) => <TaskCard key={t.id} task={t} project={p} />)}</div>
      )}
    </div>
  );
}
