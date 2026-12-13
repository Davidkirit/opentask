"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { approvalRate } from "@/components/Profile";
import { Avatar, CategoryTag, Empty, PageHead, SkillChip, Skeleton, categoryLabel } from "@/components/ui";
import { useOpenTask } from "@/lib/store";

// Talent discovery: contributors ranked by what has been verified, not what they claim.
export default function TalentPage() {
  const { data, name } = useOpenTask();
  const [skill, setSkill] = useState("");
  const [category, setCategory] = useState("");
  const [project, setProject] = useState("");
  const [onlyVerified, setOnlyVerified] = useState(true);

  const people = useMemo(() => Object.values(data?.profiles ?? {}).filter((p) => p.handle || p.contributions.length), [data]);
  const skills = useMemo(() => [...new Set(people.flatMap((p) => Object.keys(p.provenSkills)))].sort(), [people]);
  const categories = useMemo(() => [...new Set(people.flatMap((p) => Object.keys(p.categories)))].sort(), [people]);

  const shown = people
    .filter((p) => !onlyVerified || p.contributions.length > 0)
    .filter((p) => !skill || p.provenSkills[skill])
    .filter((p) => !category || p.categories[category])
    .filter((p) => project === "" || p.projects.includes(Number(project)))
    .sort((a, b) => (skill ? (b.provenSkills[skill] ?? 0) - (a.provenSkills[skill] ?? 0) : 0) || b.contributions.length - a.contributions.length);

  return (
    <div className="wrap py-12">
      <PageHead title="Find contributors" sub="Filter by what people have proven: skills, categories and the projects that verified their work." />
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
        <label className="sr-only" htmlFor="skill">Proven skill</label>
        <select id="skill" className="field" value={skill} onChange={(e) => setSkill(e.target.value)}>
          <option value="">Any proven skill</option>
          {skills.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="sr-only" htmlFor="cat">Category</label>
        <select id="cat" className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Any category</option>
          {categories.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
        </select>
        <label className="sr-only" htmlFor="proj">Verified by project</label>
        <select id="proj" className="field" value={project} onChange={(e) => setProject(e.target.value)}>
          <option value="">Verified by any project</option>
          {data?.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <label className="flex h-11 items-center gap-2 px-1 text-sm text-muted">
          <input type="checkbox" className="size-4 accent-[var(--color-accent)]" checked={onlyVerified} onChange={(e) => setOnlyVerified(e.target.checked)} />
          With verified work
        </label>
      </div>

      {!data && <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-56" />)}</div>}
      {data && shown.length === 0 && <Empty title="Nobody matches these filters">Try a different skill or category.</Empty>}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => {
          const rate = approvalRate(p);
          const top = Object.entries(p.provenSkills).sort((a, b) => b[1] - a[1]).slice(0, 4);
          return (
            <Link key={p.address} href={`/u/${p.address}`} className="card-link flex flex-col gap-4 p-5">
              <div className="flex items-center gap-3">
                <Avatar address={p.address} />
                <div className="min-w-0">
                  <p className="font-medium">{name(p.address)}</p>
                  <p className="truncate text-sm text-muted">{p.headline || "No headline yet"}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {Object.entries(p.categories).map(([c, n]) => (
                  <span key={c} className="flex items-center gap-1.5"><CategoryTag category={c} /><span className="font-mono text-xs text-muted">×{n}</span></span>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {top.map(([s, n]) => <SkillChip key={s} skill={s} count={n} />)}
                {top.length === 0 && <span className="text-sm text-muted">No proven skills yet</span>}
              </div>
              <div className="mt-auto flex flex-wrap gap-x-5 gap-y-1 whitespace-nowrap border-t border-line pt-3 font-mono text-sm">
                <span>{p.contributions.length} <span className="text-muted">verified</span></span>
                <span>{p.projects.length} <span className="text-muted">projects</span></span>
                <span>{rate === null ? "—" : `${rate}%`} <span className="text-muted">approved</span></span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
