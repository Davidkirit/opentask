"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Who } from "@/components/Who";
import { Empty, EvidenceList, PageHead, Proof, RowSkeletons, TickRing } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { useOpenTask } from "@/lib/store";

// A single verified contribution: the thing a contributor links to as proof. The ring is closed.
export function RecordPage() {
  const { id } = useParams<{ id: string }>();
  const { data, name, demo } = useOpenTask();
  const c = data?.contributions[Number(id)];
  if (!data) return <><PageHead title="Verified record" /><div className="wrap page-body"><RowSkeletons n={3} /></div></>;
  if (!c)
    return (
      <><PageHead title="Record not found" /><div className="wrap page-body"><Empty title="No record has this number"><Link href="/talent" className="link">Browse contributors</Link></Empty></div></>
    );
  const p = data.projects[c.projectId];
  return (
    <>
      <PageHead
        long
        title={c.title}
        sub={<>Done by <Link href={`/u/${c.contributor}`} className="font-medium underline underline-offset-4">{name(c.contributor)}</Link> for <Link href={`/projects/${p.id}`} className="font-medium underline underline-offset-4">{p.name}</Link>. Approved {fmtDate(c.createdAt)}.</>}
        beside={
          <TickRing lit={1} n={120} className="size-64 self-center lg:size-[380px]" label={`Verified record number ${c.id}`}>
            <span><span className="block text-[length:var(--text-display)] font-medium leading-none tracking-[-0.05em]">#{c.id}</span><span className="mt-2 block text-lg">Verified</span></span>
          </TickRing>
        }
      />
      <div className="wrap page-body grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          {c.feedback && <blockquote className="text-[length:var(--text-section)] font-medium leading-[1.08] tracking-[-0.035em]">&ldquo;{c.feedback}&rdquo;</blockquote>}
          <p className="mt-5 text-muted">{c.feedback ? "" : "Approved by "}<Who address={c.approvedBy} />{c.feedback && `, admin of ${p.name}, who approved it`}</p>
        </div>
        <div className="flex flex-col gap-8">
          <section>
            <h2 className="mb-3 text-[length:var(--text-title)]">Evidence</h2>
            <EvidenceList evidence={c.evidence} />
          </section>
          {c.skills.length > 0 && (
            <section>
              <h2 className="mb-2 text-[length:var(--text-title)]">Skills proven</h2>
              <p className="text-ink-2">{c.skills.join(", ")}</p>
            </section>
          )}
          <p className="flex flex-wrap items-center justify-between gap-4 border-t border-rule-2 pt-5 text-sm text-muted">
            <Link href={`/opportunities/${c.taskId}`} className="link">See the original opportunity</Link>
            <Proof sub={`c/${c.id}`} label="See this record on Gno.land" />
          </p>
          {demo && <p className="text-sm text-muted">This is demo data. On a live network, the approval itself writes this record.</p>}
        </div>
      </div>
    </>
  );
}
