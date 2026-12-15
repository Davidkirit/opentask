import Link from "next/link";
import { fmtDate } from "@/lib/format";
import type { Contribution, Profile, Project } from "@/lib/types";
import { EvidenceList, Proof, ShieldIcon, categoryLabel } from "./ui";
import { Who } from "./Who";

export function approvalRate(p: Profile): number | null {
  const reviewed = p.contributions.length + p.rejections;
  return reviewed ? Math.round((p.contributions.length / reviewed) * 100) : null;
}

/** The four figures, set large. No boxes: the band or the page is the surface. */
export function ProfileStats({ profile }: { profile: Profile }) {
  const rate = approvalRate(profile);
  const stats = [
    { n: profile.contributions.length, label: "verified" },
    { n: profile.projects.length, label: profile.projects.length === 1 ? "project" : "projects" },
    { n: Object.keys(profile.categories).length, label: Object.keys(profile.categories).length === 1 ? "category" : "categories" },
    { n: rate === null ? "None" : `${rate}%`, label: rate === null ? "reviewed yet" : "approved" },
  ];
  return (
    <dl className="figures">
      {stats.map((s) => (
        <div key={s.label}>
          <dd>{s.n}</dd>
          <dt>{s.label}</dt>
        </div>
      ))}
    </dl>
  );
}

/** Proven skills: one mark for each approved piece of work, so the count is the picture. */
export function SkillMarks({ skills, limit, empty = "Skills appear here once work is verified." }: { skills: Record<string, number>; limit?: number; empty?: string }) {
  const entries = Object.entries(skills).sort((a, b) => b[1] - a[1]).slice(0, limit);
  if (entries.length === 0) return <p className="text-muted">{empty}</p>;
  return (
    <ul className="border-t border-rule-2">
      {entries.map(([skill, n]) => (
        <li key={skill} className="flex items-center justify-between gap-4 border-b border-rule-2 py-2.5">
          <span>{skill}</span>
          <span className="flex gap-[3px]" role="img" aria-label={`${n} verified`}>
            {Array.from({ length: Math.min(n, 24) }, (_, i) => <span key={i} className="h-4 w-[3px] bg-cool" />)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** A contributor on any board, name first and large. */
export function PersonRow({ p, projects }: { p: Profile; projects: Project[] }) {
  const skills = Object.entries(p.provenSkills).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([s]) => s);
  const by = p.projects.map((id) => projects[id]?.name).filter(Boolean).join(", ");
  return (
    <li className="border-b border-rule-2">
      <Link href={`/u/${p.address}`} className="person grid items-center gap-x-10 gap-y-4 py-8 md:grid-cols-[minmax(0,5fr)_minmax(0,5fr)_7rem]">
        <span className="min-w-0">
          <span className="handle block truncate pb-1 text-[length:var(--text-display)] font-medium leading-none tracking-[-0.05em]">{p.handle || `${p.address.slice(0, 7)}…`}</span>
          <span className="mt-2 block text-muted">{p.headline || "No headline yet"}</span>
        </span>
        <span className="min-w-0">
          <span className="block text-lg">{skills.join(", ") || "No proven skills yet"}</span>
          {by && <span className="mt-1 block text-sm text-muted">Verified by {by}</span>}
        </span>
        <span className={`inline-flex items-center gap-1.5 ${p.contributions.length ? "text-ok" : "text-muted"}`}>
          {p.contributions.length > 0 && <ShieldIcon />} {p.contributions.length} verified
        </span>
      </Link>
    </li>
  );
}

// The verified record: the unit of reputation.
export function RecordRow({ c, project, showContributor = false }: { c: Contribution; project?: Project; showContributor?: boolean }) {
  return (
    <article className="grid gap-x-10 gap-y-5 border-b border-rule-2 py-8 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
      <div className="min-w-0">
        <Link href={`/c/${c.id}`} className="link text-[length:var(--text-title)] font-medium leading-tight tracking-[-0.02em]">{c.title}</Link>
        <p className="mt-2 text-sm text-muted">
          {project?.name}, {categoryLabel(c.category).toLowerCase()}{showContributor && <>, by <Who address={c.contributor} /></>}
        </p>
        {c.feedback && <p className="mt-4 text-lg leading-snug text-ink-2">&ldquo;{c.feedback}&rdquo;</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <EvidenceList evidence={c.evidence} />
        <p className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
          <span>Approved by <Who address={c.approvedBy} />, <span className="measured text-cool">{fmtDate(c.createdAt)}</span></span>
          <Proof sub={`c/${c.id}`} />
        </p>
      </div>
    </article>
  );
}
