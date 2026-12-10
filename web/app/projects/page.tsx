"use client";

import Link from "next/link";
import { Empty, PageHead, ProjectLogo, Skeleton } from "@/components/ui";
import { useOpenTask } from "@/lib/store";

export default function ProjectsPage() {
  const { data } = useOpenTask();
  return (
    <div className="wrap py-12">
      <PageHead
        title="Projects"
        sub="Each project is owned by an address, and only its admins can publish opportunities and verify work."
        action={<Link href="/dashboard?tab=projects" className="btn btn-ghost">Register a project</Link>}
      />
      {!data && <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-48" />)}</div>}
      {data && data.projects.length === 0 && (
        <Empty title="No projects yet"><Link href="/dashboard?tab=projects" className="link">Register the first one</Link></Empty>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {data?.projects.map((p) => {
          const open = data.tasks.filter((t) => t.projectId === p.id && t.status === "open").length;
          const verified = data.contributions.filter((c) => c.projectId === p.id);
          const people = new Set(verified.map((c) => c.contributor)).size;
          return (
            <Link key={p.id} href={`/projects/${p.id}`} className="card-link flex flex-col gap-4 p-6">
              <div className="flex items-center gap-3">
                <ProjectLogo name={p.name} url={p.logoURL} />
                <h2 className="text-xl font-medium">{p.name}</h2>
              </div>
              <p className="text-sm text-muted">{p.description}</p>
              <div className="mt-auto flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-4 font-mono text-sm">
                <span><span className="text-st-open">{open}</span> <span className="text-muted">open</span></span>
                <span><span className="text-st-accepted">{verified.length}</span> <span className="text-muted">verified</span></span>
                <span>{people} <span className="text-muted">contributor{people === 1 ? "" : "s"}</span></span>
                <span>{p.admins.length} <span className="text-muted">admin{p.admins.length === 1 ? "" : "s"}</span></span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
