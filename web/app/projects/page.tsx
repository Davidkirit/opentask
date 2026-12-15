"use client";

import Link from "next/link";
import { Arrow, Empty, PageHead, RowSkeletons, TickRing } from "@/components/ui";
import { useOpenTask } from "@/lib/store";

export default function ProjectsPage() {
  const { data } = useOpenTask();
  return (
    <>
      <PageHead
        title="Projects"
        sub="Each project is owned by an address, and only its admins can publish opportunities and verify work."
        action={<Link href="/dashboard?tab=projects" className="btn btn-line h-12 px-5">Register a project <Arrow /></Link>}
      />
      <div className="wrap page-body">
        {!data && <RowSkeletons n={4} />}
        {data && data.projects.length === 0 && (
          <Empty title="No projects yet"><Link href="/dashboard?tab=projects" className="link">Register the first one</Link></Empty>
        )}
        {data && data.projects.length > 0 && (
          <div className="board">
            {data.projects.map((p) => {
              const tasks = data.tasks.filter((t) => t.projectId === p.id);
              const open = tasks.filter((t) => t.status === "open").length;
              const done = tasks.filter((t) => t.status === "approved").length;
              return (
                <Link key={p.id} href={`/projects/${p.id}`} className="board-row grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-8 gap-y-3 py-7 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)_88px_28px]">
                  <span className="name ink block truncate pb-1 text-[length:var(--text-display)] font-medium leading-none tracking-[-0.05em] text-ink">{p.name}</span>
                  <span className="col-span-2 row-start-2 lg:col-span-1 lg:row-start-auto">
                    <span className="ink block text-lg text-ink">{p.description}</span>
                    <span className="dim mt-1 block text-sm text-muted">{open} open now, {done} of {tasks.length} verified</span>
                  </span>
                  <TickRing lit={tasks.length ? done / tasks.length : 0} className="size-[72px] lg:size-[88px]"><span className="ink measured text-lg">{done}/{tasks.length}</span></TickRing>
                  <span className="go hidden lg:block"><Arrow /></span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
