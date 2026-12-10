"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { OpportunityCard } from "@/components/OpportunityCard";
import { RecordCard } from "@/components/Profile";
import { Who } from "@/components/Who";
import { Empty, Proof, ProjectLogo, Skeleton } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { useOpenTask } from "@/lib/store";

export function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useOpenTask();
  const p = data?.projects[Number(id)];
  if (!data) return <div className="wrap py-12"><Skeleton className="h-64" /></div>;
  if (!p)
    return (
      <div className="wrap py-12">
        <Empty title="Project not found"><Link href="/projects" className="link">All projects</Link></Empty>
      </div>
    );
  const tasks = data.tasks.filter((t) => t.projectId === p.id);
  const open = tasks.filter((t) => t.status !== "approved");
  const records = data.contributions.filter((c) => c.projectId === p.id).reverse();

  return (
    <div className="wrap py-12">
      <Link href="/projects" className="link text-sm text-muted">← Projects</Link>
      <header className="mt-6 grid gap-8 border-b border-line pb-10 lg:grid-cols-[1fr_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center gap-4">
            <ProjectLogo name={p.name} url={p.logoURL} size="size-14" />
            <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">{p.name}</h1>
          </div>
          <p className="max-w-2xl text-lg text-muted">{p.description}</p>
          {p.links.length > 0 && (
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {p.links.map((l) => (
                <li key={l}><a href={l} target="_blank" rel="noopener noreferrer" className="link font-mono text-sm text-accent">{l.replace(/^https?:\/\//, "")}</a></li>
              ))}
            </ul>
          )}
        </div>
        <div className="card divide-y divide-line self-start text-sm">
          <div className="flex justify-between gap-4 px-4 py-3"><span className="text-muted">Owner</span><Who address={p.owner} /></div>
          <div className="flex justify-between gap-4 px-4 py-3">
            <span className="text-muted">Admins</span>
            <span className="flex flex-col items-end gap-1">{p.admins.map((a) => <Who key={a} address={a} />)}</span>
          </div>
          <div className="flex justify-between gap-4 px-4 py-3"><span className="text-muted">Registered</span>{fmtDate(p.createdAt)}</div>
          <div className="px-4 py-3"><Proof sub={`p/${p.id}`} label="See this project on Gno.land" /></div>
        </div>
      </header>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-medium">Opportunities <span className="font-mono text-sm text-muted">{open.length}</span></h2>
        {open.length === 0 ? (
          <Empty title="No open opportunities">Everything this project published has been verified.</Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {open.map((t) => <OpportunityCard key={t.id} task={t} project={p} />)}
          </div>
        )}
      </section>

      <section className="mt-12">
        <h2 className="mb-4 text-xl font-medium">Verified contributions <span className="font-mono text-sm text-muted">{records.length}</span></h2>
        {records.length === 0 ? (
          <Empty title="Nothing verified yet">Approved work for {p.name} appears here.</Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {records.map((c) => <RecordCard key={c.id} c={c} project={p} showContributor />)}
          </div>
        )}
      </section>
    </div>
  );
}
