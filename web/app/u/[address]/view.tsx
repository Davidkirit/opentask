"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { OpportunityCard } from "@/components/OpportunityCard";
import { CategoryBreakdown, DeclaredSkills, ProfileStats, RecordCard, SkillBars } from "@/components/Profile";
import { Avatar, Empty, Proof, ShieldIcon, Skeleton } from "@/components/ui";
import { config } from "@/lib/config";
import { fmtDate } from "@/lib/format";
import { useOpenTask } from "@/lib/store";

export function ProfilePage() {
  const { address } = useParams<{ address: string }>();
  const { data, profile, account, name } = useOpenTask();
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

  if (!data) return <div className="wrap py-12"><Skeleton className="h-64" /></div>;

  return (
    <div className="wrap py-12">
      <div className="flex flex-col gap-6 border-b border-line pb-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar address={address} size="size-16" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-medium tracking-tight sm:text-3xl">{p.handle ? `@${p.handle}` : name(address)}</h1>
            {p.headline && <p className="mt-1 text-muted">{p.headline}</p>}
            <p className="mt-1 truncate font-mono text-xs text-muted" title={address}>{address}</p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {mine && <Link href="/dashboard" className="btn btn-ghost">Edit profile</Link>}
          <button className="btn btn-ghost" onClick={share}>{copied ? "Link copied" : "Share profile"}</button>
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="flex min-w-0 flex-col gap-10">
          <ProfileStats profile={p} />

          <section data-tour="verified">
            <h2 className="mb-1 flex items-center gap-2 text-xl font-medium"><ShieldIcon className="size-4 text-st-accepted" /> Verified work</h2>
            <p className="mb-4 text-sm text-muted">
              Approved by a project admin{config.source === "chain" ? " and recorded on Gno.land" : ""}. Nobody can verify their own work.
            </p>
            {records.length === 0 ? (
              <Empty title="No verified contributions yet">
                {mine ? <Link href="/discover" className="link">Find a first opportunity</Link> : "Approved work will appear here."}
              </Empty>
            ) : (
              <div className="flex flex-col gap-4">
                {records.map((c) => <RecordCard key={c.id} c={c} project={data.projects[c.projectId]} />)}
              </div>
            )}
          </section>

          {active.length > 0 && (
            <section>
              <h2 className="mb-4 text-xl font-medium">In progress</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {active.map((t) => <OpportunityCard key={t.id} task={t} project={data.projects[t.projectId]} />)}
              </div>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <div className="card flex flex-col gap-4 p-5">
            <h2 className="text-sm font-medium">Proven skills</h2>
            <SkillBars skills={p.provenSkills} />
            <CategoryBreakdown categories={p.categories} />
          </div>
          <div className="card flex flex-col gap-4 p-5">
            <div>
              <h2 className="text-sm font-medium">Says about themselves</h2>
              <p className="mt-1 text-xs text-muted">Self-declared, not verified</p>
            </div>
            <DeclaredSkills profile={p} />
            {!p.skills.length && !p.interests.length && <p className="text-sm text-muted">Nothing added yet.</p>}
          </div>
          <div className="card divide-y divide-line text-sm">
            <div className="flex justify-between gap-4 px-4 py-3"><span className="text-muted">Submissions</span><span className="font-mono">{p.submissions}</span></div>
            <div className="flex justify-between gap-4 px-4 py-3"><span className="text-muted">Revisions requested</span><span className="font-mono">{p.revisions}</span></div>
            <div className="flex justify-between gap-4 px-4 py-3"><span className="text-muted">Rejected</span><span className="font-mono">{p.rejections}</span></div>
            {p.joinedAt > 0 && <div className="flex justify-between gap-4 px-4 py-3"><span className="text-muted">Joined</span>{fmtDate(p.joinedAt)}</div>}
            {admins.length > 0 && (
              <div className="flex justify-between gap-4 px-4 py-3">
                <span className="text-muted">Admin of</span>
                <span className="flex flex-col items-end gap-1">{admins.map((x) => <Link key={x.id} href={`/projects/${x.id}`} className="link">{x.name}</Link>)}</span>
              </div>
            )}
            <div className="px-4 py-3"><Proof sub={`u/${address}`} label="See this profile on Gno.land" /></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
