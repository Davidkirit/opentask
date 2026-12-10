"use client";

import Link from "next/link";
import { Empty, PageHead, Skeleton } from "@/components/ui";
import { useOpenTask } from "@/lib/store";

export default function ProjectsPage() {
  const { data } = useOpenTask();
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <PageHead
        title="Projects"
        sub="Every project is owned by its maintainer's address. Only they can publish and review its tasks."
        action={<Link href="/dashboard" className="btn btn-ghost">Create a project</Link>}
      />
      {!data && <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-44" />)}</div>}
      {data && data.projects.length === 0 && (
        <Empty title="No projects yet"><Link href="/dashboard" className="link">Create the first one</Link></Empty>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {data?.projects.map((p) => {
          const ts = data.tasks.filter((t) => t.projectId === p.id);
          const open = ts.filter((t) => t.status === "open").length;
          const done = ts.filter((t) => t.status === "accepted").length;
          return (
            <Link key={p.id} href={`/projects/${p.id}`} className="card-link flex flex-col gap-4 p-6">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-xl font-medium">{p.name}</h2>
                <span className="font-mono text-xs text-muted">#{p.id}</span>
              </div>
              <p className="text-sm text-muted">{p.description}</p>
              <div className="mt-auto flex gap-6 border-t border-line pt-4 font-mono text-sm">
                <span><span className="text-st-open">{open}</span> <span className="text-muted">open</span></span>
                <span><span className="text-st-accepted">{done}</span> <span className="text-muted">accepted</span></span>
                <span><span>{ts.length}</span> <span className="text-muted">total</span></span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
