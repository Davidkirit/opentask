"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { OpportunityRow } from "@/components/OpportunityRow";
import { RecordRow } from "@/components/Profile";
import { Who } from "@/components/Who";
import { Empty, PageHead, Proof, RowSkeletons, TickRing } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { useOpenTask } from "@/lib/store";

export function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useOpenTask();
  const p = data?.projects[Number(id)];
  if (!data) return <><PageHead title="Project" /><div className="wrap page-body"><RowSkeletons /></div></>;
  if (!p)
    return (
      <><PageHead title="Project not found" /><div className="wrap page-body"><Empty title="There is no project at this address"><Link href="/projects" className="link">All projects</Link></Empty></div></>
    );
  const tasks = data.tasks.filter((t) => t.projectId === p.id);
  const open = tasks.filter((t) => t.status !== "approved");
  const records = data.contributions.filter((c) => c.projectId === p.id).reverse();

  return (
    <>
      <PageHead
        title={p.name}
        above={<Link href="/projects" className="underline underline-offset-4">All projects</Link>}
        sub={<>{p.description}{p.links.map((l) => <a key={l} href={l} target="_blank" rel="noopener noreferrer" className="mt-2 block w-fit break-all text-base underline underline-offset-4">{l.replace(/^https?:\/\//, "")}</a>)}</>}
        beside={
          <TickRing n={96} lit={tasks.length ? records.length / tasks.length : 0} className="size-48 lg:size-60" label={`${records.length} of ${tasks.length} verified`}>
            <span><span className="block text-5xl font-medium leading-none tracking-[-0.05em]">{records.length}/{tasks.length}</span><span className="mt-1 block text-sm">verified</span></span>
          </TickRing>
        }
      />
      <div className="wrap page-body flex flex-col gap-20">
        <section>
          <h2 className="section-title">Work to do</h2>
          {open.length === 0 ? (
            <Empty title="Nothing open right now">Everything {p.name} published has been verified.</Empty>
          ) : (
            <div className="board">{open.map((t) => <OpportunityRow key={t.id} task={t} project={p} />)}</div>
          )}
        </section>
        <section>
          <h2 className="section-title">Work it verified</h2>
          {records.length === 0 ? (
            <Empty title="Nothing verified yet">Approved work for {p.name} appears here.</Empty>
          ) : (
            <div className="board">{records.map((c) => <RecordRow key={c.id} c={c} project={p} showContributor />)}</div>
          )}
        </section>
        <p className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm text-muted">
          <span>Owned by <Who address={p.owner} /></span>
          <span>Admins {p.admins.map((a, i) => <span key={a}>{i > 0 && ", "}<Who address={a} /></span>)}</span>
          <span>Registered {fmtDate(p.createdAt)}</span>
          <Proof sub={`p/${p.id}`} label="See this project on Gno.land" />
        </p>
      </div>
    </>
  );
}
