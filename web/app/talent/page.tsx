"use client";

import { useMemo, useState } from "react";
import { PersonRow } from "@/components/Profile";
import { Empty, PageHead, RowSkeletons, categoryLabel } from "@/components/ui";
import { useOpenTask } from "@/lib/store";

// Talent discovery: contributors ranked by what has been verified, not what they claim.
export default function TalentPage() {
  const { data } = useOpenTask();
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
    <>
      <PageHead title="Talent" sub="Find contributors by what they have proven: skills, categories and the projects that verified their work." />
      <div className="wrap page-body">
      <div className="mb-10 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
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
        <label className="flex h-11 items-center cursor-pointer gap-2.5 px-1 text-ink-2">
          <input type="checkbox" className="check" checked={onlyVerified} onChange={(e) => setOnlyVerified(e.target.checked)} />
          With verified work
        </label>
      </div>

      {!data && <RowSkeletons n={3} />}
      {data && shown.length === 0 && <Empty title="Nobody matches these filters">Try a different skill or category.</Empty>}
      {data && shown.length > 0 && <ul key={`${skill}${category}${project}`} className="board swap-in">{shown.map((p) => <PersonRow key={p.address} p={p} projects={data.projects} />)}</ul>}
      </div>
    </>
  );
}
