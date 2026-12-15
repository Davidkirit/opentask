"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useOpenTask } from "@/lib/store";
import { categoryLabel } from "./ui";

type Hit = { href: string; title: string; sub: string; group: string };

export const SearchIcon = () => (
  <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
    <circle cx="9" cy="9" r="5.5" /><path d="m13.2 13.2 3.8 3.8" />
  </svg>
);

const opened = new Set<() => void>();
export const openSearch = () => opened.forEach((f) => f());

/** Find any opportunity, project or person from any page. Opens with "/" or Cmd/Ctrl K. */
export function Search() {
  const { data, demo } = useOpenTask();
  const router = useRouter();
  const box = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);

  useEffect(() => {
    const open = () => {
      if (document.querySelector("dialog[open]:not(.search)")) return;
      setQ("");
      setAt(0);
      if (!box.current?.open) box.current?.showModal();
    };
    const key = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest?.("input, textarea, select, [contenteditable]");
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey)) {
        e.preventDefault();
        open();
      }
    };
    opened.add(open);
    document.addEventListener("keydown", key);
    return () => {
      opened.delete(open);
      document.removeEventListener("keydown", key);
    };
  }, []);

  const hits = useMemo<Hit[]>(() => {
    if (!data) return [];
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const match = (s: string) => words.every((w) => s.toLowerCase().includes(w));
    const tasks = data.tasks
      .filter((t) => (words.length ? match(`${t.title} ${t.skills.join(" ")} ${t.category} ${data.projects[t.projectId]?.name}`) : t.status === "open"))
      .slice(0, words.length ? 5 : 4)
      .map((t) => ({ href: `/opportunities/${t.id}`, title: t.title, sub: `${data.projects[t.projectId]?.name}, ${categoryLabel(t.category).toLowerCase()}`, group: words.length ? "Opportunities" : "Open now" }));
    if (!words.length) return tasks;
    const projects = data.projects.filter((p) => match(`${p.name} ${p.description}`)).slice(0, 3)
      .map((p) => ({ href: `/projects/${p.id}`, title: p.name, sub: p.description, group: "Projects" }));
    const people = Object.values(data.profiles).filter((p) => p.handle && match(`${p.handle} ${p.headline} ${Object.keys(p.provenSkills).join(" ")}`)).slice(0, 3)
      .map((p) => ({ href: `/u/${p.address}`, title: p.handle, sub: p.headline || "Contributor", group: "People" }));
    return [...tasks, ...projects, ...people];
  }, [data, q]);

  const go = (h?: Hit) => {
    if (!h) return;
    box.current?.close();
    router.push(h.href);
  };

  return (
    <dialog ref={box} className="search" aria-label="Search" onClick={(e) => e.target === box.current && box.current.close()}>
      <div className="search-in">
        <div className="flex items-center gap-3 border-b border-rule-2 px-5">
          <SearchIcon />
          <input
            autoFocus value={q} placeholder="Tasks, projects, people" className="h-16 min-w-0 flex-1 bg-transparent text-base sm:text-xl text-ink outline-none placeholder:text-muted"
            role="combobox" aria-label="Search opportunities, projects and people" aria-expanded={hits.length > 0} aria-controls="search-hits" aria-activedescendant={hits[at] ? `hit-${at}` : undefined}
            onChange={(e) => { setQ(e.target.value); setAt(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                if (hits.length) setAt((at + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length);
              }
              if (e.key === "Enter") go(hits[at]);
            }}
          />
          <button className="-mr-2 min-h-11 px-2 text-sm text-muted hover:text-ink" onClick={() => box.current?.close()}>Close</button>
        </div>
        <div id="search-hits" role="listbox" aria-label="Results" className="max-h-[60dvh] overflow-y-auto p-2">
          {hits.map((h, i) => (
            <div key={h.href} role="presentation">
              {h.group !== hits[i - 1]?.group && <p role="presentation" className="px-3 pb-1 pt-3 text-sm text-muted">{h.group}</p>}
              <button id={`hit-${i}`} role="option" aria-selected={i === at} tabIndex={-1} className="hit" onPointerMove={() => at !== i && setAt(i)} onClick={() => go(h)}>
                <span className="truncate text-lg font-medium tracking-[-0.015em]">{h.title}</span>
                <span className="hit-sub truncate text-sm">{h.sub}</span>
              </button>
            </div>
          ))}
          {data && hits.length === 0 && <p className="px-3 py-8 text-muted">{q ? <>Nothing matches &ldquo;{q}&rdquo;{demo ? " in the demo" : ""}.</> : "Type to search."}</p>}
        </div>
      </div>
    </dialog>
  );
}
