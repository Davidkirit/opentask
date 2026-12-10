"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Who } from "@/components/Who";
import { CategoryTag, Empty, EvidenceList, Proof, ProjectLogo, ShieldIcon, SkillChip, Skeleton } from "@/components/ui";
import { config } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { useOpenTask } from "@/lib/store";

// A single verified contribution: the thing a contributor links to as proof.
export function RecordPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useOpenTask();
  const c = data?.contributions[Number(id)];
  if (!data) return <div className="wrap py-12 [&>*]:max-w-3xl"><Skeleton className="h-64" /></div>;
  if (!c)
    return (
      <div className="wrap py-12 [&>*]:max-w-3xl">
        <Empty title="Record not found"><Link href="/talent" className="link">Browse contributors</Link></Empty>
      </div>
    );
  const p = data.projects[c.projectId];
  return (
    <div className="wrap py-12 [&>*]:max-w-3xl">
      <p className="inline-flex items-center gap-2 font-mono text-sm text-st-accepted">
        <ShieldIcon className="size-4" /> Verified contribution #{c.id}
      </p>
      <h1 className="mt-4 text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{c.title}</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
        <span>by <Who address={c.contributor} /></span>
        <Link href={`/projects/${p.id}`} className="flex items-center gap-2 hover:text-ink">
          <ProjectLogo name={p.name} url={p.logoURL} size="size-6" /> {p.name}
        </Link>
        <CategoryTag category={c.category} />
      </div>

      <div className="card mt-8 divide-y divide-line">
        <section className="flex flex-col gap-3 p-5">
          <h2 className="text-sm font-medium text-muted">Evidence</h2>
          <EvidenceList evidence={c.evidence} />
        </section>
        {c.feedback && (
          <section className="flex flex-col gap-2 p-5">
            <h2 className="text-sm font-medium text-muted">Reviewer feedback</h2>
            <p className="text-lg text-ink/90">&ldquo;{c.feedback}&rdquo;</p>
          </section>
        )}
        {c.skills.length > 0 && (
          <section className="flex flex-wrap items-center gap-2 p-5">
            <h2 className="mr-2 text-sm font-medium text-muted">Skills proven</h2>
            {c.skills.map((s) => <SkillChip key={s} skill={s} />)}
          </section>
        )}
        <dl className="grid gap-4 p-5 text-sm sm:grid-cols-3">
          <div><dt className="text-muted">Approved by</dt><dd className="mt-1"><Who address={c.approvedBy} /></dd></div>
          <div><dt className="text-muted">Verified</dt><dd className="mt-1">{fmtDate(c.createdAt)}</dd></div>
          <div><dt className="text-muted">Opportunity</dt><dd className="mt-1"><Link href={`/opportunities/${c.taskId}`} className="link">#{c.taskId}</Link></dd></div>
        </dl>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <Proof sub={`c/${c.id}`} label="See this record on Gno.land" />
        <p className="text-xs text-muted">
          {config.source === "chain" ? "Written by the OpenTask realm when the work was approved." : "Demo record. On a chain, the realm writes it when the work is approved."}
        </p>
      </div>
    </div>
  );
}
