"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { OpportunityRow } from "@/components/OpportunityRow";
import { ProfileStats, RecordRow, SkillMarks } from "@/components/Profile";
import { Empty, PageHead, Proof, RowSkeletons } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { useOpenTask } from "@/lib/store";

export function ProfilePage() {
  const { address } = useParams<{ address: string }>();
  const { data, profile, account, name, demo } = useOpenTask();
  const [copied, setCopied] = useState(false);
  const p = profile(address);
  const mine = account === address;
  const admins = data?.projects.filter((x) => x.admins.includes(address)) ?? [];
  const active = data?.tasks.filter((t) => t.contributor === address && ["assigned", "submitted", "revision"].includes(t.status)) ?? [];
  const records = data?.contributions.filter((c) => c.contributor === address).reverse() ?? [];

  const share = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!data) return <><PageHead title="Contributor" /><div className="wrap page-body"><RowSkeletons /></div></>;

  return (
    <>
      <PageHead
        title={p.handle || name(address)}
        sub={<>{p.headline}<span className="measured mt-2 block break-all text-sm" title={address}>{address}</span></>}
        action={
          <>
            {mine && <Link href="/dashboard" className="btn btn-line h-12 px-5">Edit profile</Link>}
            <button className="btn btn-ink h-12 px-5" onClick={share}><span key={String(copied)} className="swap-in">{copied ? "Link copied" : "Share profile"}</span></button>
          </>
        }
      >
        <ProfileStats profile={p} />
      </PageHead>

      <div className="wrap page-body grid gap-x-16 gap-y-16 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-16">
          <section data-tour="verified">
            <h2 className="section-title">Verified work</h2>
            {records.length === 0 ? (
              <Empty title="No verified contributions yet">
                {mine ? <Link href="/discover" className="link">Find a first opportunity</Link> : "Approved work will appear here."}
              </Empty>
            ) : (
              <div className="board">{records.map((c) => <RecordRow key={c.id} c={c} project={data.projects[c.projectId]} />)}</div>
            )}
            <p className="mt-4 text-sm text-muted">Approved by a project admin{demo ? "" : " and recorded on Gno.land"}. Nobody can verify their own work.</p>
          </section>
          {active.length > 0 && (
            <section>
              <h2 className="section-title">Working on now</h2>
              <div className="board">{active.map((t) => <OpportunityRow key={t.id} task={t} project={data.projects[t.projectId]} />)}</div>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-12">
          <section>
            <h2 className="mb-4 text-[length:var(--text-title)]">Proven skills</h2>
            <SkillMarks skills={p.provenSkills} />
          </section>
          <section>
            <h2 className="mb-2 text-[length:var(--text-title)]">In their own words</h2>
            <p className="text-ink-2">{p.skills.length ? p.skills.join(", ") : "Nothing added yet."}</p>
            {p.interests.length > 0 && <p className="mt-2 text-muted">Interested in {p.interests.join(", ")}.</p>}
            <p className="mt-2 text-sm text-muted">Self-declared, not verified.</p>
          </section>
          <section className="text-muted">
            <p>{p.submissions} submission{p.submissions === 1 ? "" : "s"}, {p.revisions} sent back for changes, {p.rejections} rejected.{p.joinedAt > 0 && ` Joined ${fmtDate(p.joinedAt)}.`}</p>
            {admins.length > 0 && <p className="mt-2">Admin of {admins.map((x, i) => <span key={x.id}>{i > 0 && ", "}<Link href={`/projects/${x.id}`} className="link text-ink-2">{x.name}</Link></span>)}.</p>}
            <div className="mt-4"><Proof sub={`u/${address}`} label="See this profile on Gno.land" /></div>
          </section>
        </aside>
      </div>
    </>
  );
}
