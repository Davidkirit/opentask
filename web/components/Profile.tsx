import Link from "next/link";
import { fmtDate } from "@/lib/format";
import type { Contribution, Profile, Project } from "@/lib/types";
import { CategoryTag, EvidenceList, Proof, ProjectLogo, SkillChip, categoryLabel } from "./ui";
import { Who } from "./Who";

export function approvalRate(p: Profile): number | null {
  const reviewed = p.contributions.length + p.rejections;
  return reviewed ? Math.round((p.contributions.length / reviewed) * 100) : null;
}

export function ProfileStats({ profile, compact = false }: { profile: Profile; compact?: boolean }) {
  const rate = approvalRate(profile);
  const stats = [
    { n: profile.contributions.length, label: "Verified contributions" },
    { n: profile.projects.length, label: "Projects" },
    { n: Object.keys(profile.categories).length, label: "Categories" },
    { n: rate === null ? "—" : `${rate}%`, label: "Approval rate" },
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

export function SkillBars({ skills, limit, empty = "Skills appear here once work is verified." }: { skills: Record<string, number>; limit?: number; empty?: string }) {
  const entries = Object.entries(skills).sort((a, b) => b[1] - a[1]).slice(0, limit);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  if (entries.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col gap-2.5">
      {entries.map(([skill, n]) => (
        <li key={skill} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm">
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

export function CategoryBreakdown({ categories }: { categories: Record<string, number> }) {
  const entries = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {entries.map(([c, n]) => (
        <li key={c} className="flex items-center gap-2 rounded-sm border border-line px-2.5 py-1.5">
          <CategoryTag category={c} />
          <span className="font-mono text-xs text-muted">×{n}</span>
        </li>
      ))}
    </ul>
  );
}

export function DeclaredSkills({ profile }: { profile: Profile }) {
  if (!profile.skills.length && !profile.interests.length) return null;
  return (
    <div className="flex flex-col gap-3">
      {profile.skills.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {profile.skills.map((s) => <SkillChip key={s} skill={s} />)}
        </div>
      )}
      {profile.interests.length > 0 && <p className="text-sm text-muted">Interested in {profile.interests.join(", ")}</p>}
    </div>
  );
}

// The verified record: the unit of reputation.
export function RecordCard({ c, project, showContributor = false }: { c: Contribution; project?: Project; showContributor?: boolean }) {
  return (
    <article className="card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <ProjectLogo name={project?.name ?? "?"} url={project?.logoURL} size="size-9" />
          <div className="min-w-0">
            <Link href={`/c/${c.id}`} className="link font-medium">{c.title}</Link>
            <p className="mt-0.5 text-sm text-muted">
              {project?.name} · {categoryLabel(c.category)}
              {showContributor && <> · by <Who address={c.contributor} /></>}
            </p>
          </div>
        </div>
        <span className="font-mono text-xs text-muted">{fmtDate(c.createdAt)}</span>
      </div>
      <EvidenceList evidence={c.evidence} />
      {c.feedback && <p className="border-l-2 border-accent/60 pl-3 text-sm text-ink/85">&ldquo;{c.feedback}&rdquo;</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
        <span>Verified by <Who address={c.approvedBy} className="text-xs" /></span>
        <Proof sub={`c/${c.id}`} />
      </div>
    </article>
  );
}
