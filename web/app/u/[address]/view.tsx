"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Endorsements, ProfileStats, SkillBars, Timeline } from "@/components/Profile";
import { Avatar, Proof, ShieldIcon, Skeleton } from "@/components/ui";
import { config } from "@/lib/config";
import { useOpenTask } from "@/lib/store";

export function ProfilePage() {
  const { address } = useParams<{ address: string }>();
  const { data, profile, account } = useOpenTask();
  const [copied, setCopied] = useState(false);
  const p = profile(address);
  const mine = account === address;
  const maintains = data?.projects.filter((x) => x.maintainer === address) ?? [];
  const active = data?.tasks.filter((t) => t.contributor === address && ["claimed", "submitted", "rejected"].includes(t.status)) ?? [];

  const share = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <div className="flex flex-col gap-6 border-b border-line pb-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar address={address} size="size-16" />
          <div className="min-w-0">
            <p className="text-sm text-muted">{mine ? "Your contributor profile" : "Contributor"}</p>
            <h1 className="truncate font-mono text-lg sm:text-2xl" title={address}>{address}</h1>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-st-accepted">
              <ShieldIcon />{" "}
              {config.source === "mock" ? "Demo profile: every number comes from reviewed demo work" : "Every number below comes from reviewed work on Gno.land"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <button className="btn btn-ghost" onClick={share}>{copied ? "Link copied" : "Copy profile link"}</button>
          <Proof sub={`u/${address}`} label="Verify on Gno.land" />
        </div>
      </div>

      {!data ? (
        <div className="mt-10 grid gap-4"><Skeleton className="h-24" /><Skeleton className="h-64" /></div>
      ) : (
        <>
          <div className="mt-10"><ProfileStats profile={p} /></div>
          <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem]">
            <section>
              <h2 className="mb-6 text-xl font-medium">Contribution history</h2>
              <Timeline profile={p} tasks={data.tasks} projects={data.projects} />
              {p.accepted === 0 && (
                <p className="mt-4 text-sm">
                  <Link href="/tasks" className="link">Find a task</Link>{" "}
                  <span className="text-muted">to start a verifiable record.</span>
                </p>
              )}
            </section>
            <aside className="flex flex-col gap-8">
              <section>
                <h2 className="mb-4 text-xl font-medium">Proven skills</h2>
                <SkillBars skills={p.skills} />
              </section>
              {active.length > 0 && (
                <section>
                  <h2 className="mb-3 text-base font-medium">Working on</h2>
                  <ul className="flex flex-col gap-2 text-sm">
                    {active.map((t) => (
                      <li key={t.id}><Link href={`/tasks/${t.id}`} className="link">{t.title}</Link></li>
                    ))}
                  </ul>
                </section>
              )}
              {maintains.length > 0 && (
                <section>
                  <h2 className="mb-3 text-base font-medium">Maintains</h2>
                  <ul className="flex flex-col gap-2 text-sm">
                    {maintains.map((x) => (
                      <li key={x.id}><Link href={`/projects/${x.id}`} className="link">{x.name}</Link></li>
                    ))}
                  </ul>
                </section>
              )}
            </aside>
          </div>
          <section className="mt-14">
            <h2 className="mb-6 text-xl font-medium">Endorsements from maintainers</h2>
            <Endorsements profile={p} tasks={data.tasks} projects={data.projects} />
          </section>
        </>
      )}
    </div>
  );
}
