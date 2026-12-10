import Link from "next/link";
import { fmtDate } from "@/lib/format";
import type { Profile, Project, Task } from "@/lib/types";
import { Addr, Proof } from "./ui";

export function reliability(p: Profile) {
  const reviewed = p.accepted + p.rejected;
  return {
    acceptance: reviewed ? Math.round((p.accepted / reviewed) * 100) : null,
  };
}

export function ProfileStats({ profile, compact = false }: { profile: Profile; compact?: boolean }) {
  const { acceptance } = reliability(profile);
  const stats = [
    { n: profile.accepted, label: "Accepted contributions" },
    { n: profile.projects.length, label: "Projects" },
    { n: profile.submissions, label: "Submissions" },
    { n: acceptance === null ? "—" : `${acceptance}%`, label: "Acceptance rate" },
  ];
  return (
    <dl className={`grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line ${compact ? "" : "sm:grid-cols-4"}`}>
      {stats.map((s) => (
        <div key={s.label} className="bg-surface p-4">
          <dt className="text-xs text-muted">{s.label}</dt>
          <dd className="mt-1 font-mono text-2xl font-medium tabular-nums">{s.n}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SkillBars({ skills, limit }: { skills: Record<string, number>; limit?: number }) {
  const entries = Object.entries(skills).sort((a, b) => b[1] - a[1]).slice(0, limit);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  if (entries.length === 0) return <p className="text-sm text-muted">Skills appear here once work is accepted.</p>;
  return (
    <ul className="flex flex-col gap-2.5">
      {entries.map(([skill, n]) => (
        <li key={skill} className="grid grid-cols-[6.5rem_1fr_2rem] items-center gap-3 text-sm">
          <span className="truncate font-mono text-ink/85">{skill}</span>
          <span className="h-2 overflow-hidden rounded-sm bg-raised">
            <span className="block h-full rounded-sm bg-accent" style={{ width: `${(n / max) * 100}%` }} />
          </span>
          <span className="text-right font-mono text-muted tabular-nums">{n}</span>
        </li>
      ))}
    </ul>
  );
}

export function Timeline({ profile, tasks, projects }: { profile: Profile; tasks: Task[]; projects: Project[] }) {
  const items = [...profile.acceptedTasks].reverse().map((id) => tasks[id]).filter(Boolean);
  if (items.length === 0) return <p className="text-sm text-muted">No accepted work yet.</p>;
  return (
    <ol className="relative flex flex-col">
      {items.map((t) => (
        <li key={t.id} className="relative grid grid-cols-[1rem_1fr] gap-4 pb-6 last:pb-0">
          <span className="relative flex justify-center" aria-hidden>
            <span className="absolute top-2 bottom-[-0.5rem] w-px bg-line" />
            <span className="relative mt-1.5 size-2.5 rounded-full border-2 border-st-accepted bg-bg" />
          </span>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <Link href={`/tasks/${t.id}`} className="link font-medium">
                {t.title}
              </Link>
              <span className="font-mono text-xs text-muted">{fmtDate(t.reviewedAt)}</span>
            </div>
            <p className="text-sm text-muted">
              {projects[t.projectId]?.name} · {t.skills.join(", ")}
            </p>
            {t.feedback && <p className="text-sm text-ink/80">&ldquo;{t.feedback}&rdquo;</p>}
            <div>
              <Proof sub={`t/${t.id}`} />
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Endorsements({ profile, tasks, projects }: { profile: Profile; tasks: Task[]; projects: Project[] }) {
  if (profile.endorsements.length === 0) return <p className="text-sm text-muted">No endorsements yet.</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {profile.endorsements.map((e) => {
        const t = tasks[e.taskId];
        return (
          <li key={e.taskId} className="card flex flex-col gap-3 p-4">
            <p className="text-ink/90">&ldquo;{e.note}&rdquo;</p>
            <p className="mt-auto text-xs text-muted">
              <Addr address={e.from} className="text-xs" /> · maintainer of {projects[t?.projectId]?.name ?? "a project"} · on{" "}
              <Link href={`/tasks/${e.taskId}`} className="link">
                task #{e.taskId}
              </Link>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
