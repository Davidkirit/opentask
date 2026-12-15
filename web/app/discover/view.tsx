"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { OpportunityRow } from "@/components/OpportunityRow";
import { Arrow, Empty, FolderTabs, PageHead, RowSkeletons, categoryLabel } from "@/components/ui";
import { useOpenTask } from "@/lib/store";
import { ALL_CATEGORIES, MVP_CATEGORIES } from "@/lib/types";

const STATUSES = [
  { v: "open", label: "Open" },
  { v: "active", label: "In progress" },
  { v: "approved", label: "Verified" },
  { v: "", label: "Everything" },
] as const;

export function DiscoverPage() {
  const { data, error } = useOpenTask();
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const category = params.get("category") ?? "";
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<(typeof STATUSES)[number]["v"]>("open");
  const [skill, setSkill] = useState("");
  const [project, setProject] = useState("");

  const setCategory = (c: string) => router.replace(c ? `${path}?category=${c}` : path, { scroll: false });

  // The MVP shows three categories; any other one appears once a project uses it.
  const categories = useMemo(() => {
    const used = new Set(data?.tasks.map((t) => t.category));
    return ALL_CATEGORIES.filter((c) => (MVP_CATEGORIES as readonly string[]).includes(c) || used.has(c));
  }, [data]);
  const skills = useMemo(() => [...new Set(data?.tasks.flatMap((t) => t.skills) ?? [])].sort(), [data]);

  const matchStatus = (s: string) =>
    !status || (status === "active" ? ["assigned", "submitted", "revision"].includes(s) : s === status);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data?.tasks ?? [])
      .filter((t) => matchStatus(t.status))
      .filter((t) => !category || t.category === category)
      .filter((t) => !skill || t.skills.includes(skill))
      .filter((t) => project === "" || t.projectId === Number(project))
      .filter((t) => !needle || `${t.title} ${t.skills.join(" ")} ${data?.projects[t.projectId]?.name}`.toLowerCase().includes(needle))
      .sort((a, b) => b.createdAt - a.createdAt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, q, status, category, skill, project]);

  const count = (c: string) => data?.tasks.filter((t) => matchStatus(t.status) && (!c || t.category === c)).length ?? 0;

  return (
    <>
      <PageHead
        title="Discover"
        sub="Real tasks from real projects. Browse freely; you only need a wallet to take one."
        action={<Link href="/dashboard?tab=projects" className="btn btn-line h-12 px-5">Publish an opportunity <Arrow /></Link>}
      >
        <FolderTabs label="Category" value={category} onChange={setCategory} tabs={["", ...categories].map((c) => ({ v: c, label: c ? categoryLabel(c) : "Everything", n: data ? count(c) : undefined }))} />
      </PageHead>
      <div className="wrap page-body is-foldered">
        <div className="mb-10 grid grid-cols-2 gap-3 max-sm:[&>#q]:col-span-2 max-sm:[&>#status]:col-span-2 sm:grid-cols-[1fr_10rem_11rem_11rem]">
          <label className="sr-only" htmlFor="q">Search opportunities</label>
          <input id="q" className="field" placeholder="Search titles, skills and projects" value={q} onChange={(e) => setQ(e.target.value)} />
          <label className="sr-only" htmlFor="status">Status</label>
          <select id="status" className="field" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            {STATUSES.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
          </select>
          <label className="sr-only" htmlFor="skill">Skill</label>
          <select id="skill" className="field" value={skill} onChange={(e) => setSkill(e.target.value)}>
            <option value="">Any skill</option>
            {skills.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <label className="sr-only" htmlFor="project">Project</label>
          <select id="project" className="field" value={project} onChange={(e) => setProject(e.target.value)}>
            <option value="">Any project</option>
            {data?.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>

      {error && <Empty title="Couldn't reach the realm">{error}</Empty>}
      {!data && !error && <RowSkeletons n={6} />}
      {data && shown.length === 0 && (
        <Empty title={data.tasks.length ? "No opportunities match these filters" : "No opportunities yet"}>
          {data.tasks.length ? (
            <button className="link" onClick={() => { setQ(""); setSkill(""); setProject(""); setStatus(""); setCategory(""); }}>
              Clear filters
            </button>
          ) : (
            <Link href="/dashboard?tab=projects" className="link">Publish the first one</Link>
          )}
        </Empty>
      )}
      {data && shown.length > 0 && (
        <div key={`${category}${status}`} className="board swap-in">
          {shown.map((t) => <OpportunityRow key={t.id} task={t} project={data.projects[t.projectId]} />)}
        </div>
      )}
      </div>
    </>
  );
}
