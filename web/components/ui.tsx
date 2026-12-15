"use client";

import Link from "next/link";
import { proofURL } from "@/lib/config";
import { shortAddr } from "@/lib/format";
import { useOpenTask } from "@/lib/store";
import type { TaskStatus } from "@/lib/types";

const STATUS: Record<TaskStatus, { label: string; cls: string; lit: number }> = {
  open: { label: "Open", cls: "text-cool", lit: 0 },
  assigned: { label: "In progress", cls: "text-accent", lit: 0.33 },
  submitted: { label: "In review", cls: "text-ink", lit: 0.66 },
  revision: { label: "Revision requested", cls: "text-bad", lit: 0.5 },
  approved: { label: "Verified", cls: "text-ok", lit: 1 },
};

/** Status is always the ring: how far round it is, then the word. */
export function StatusBadge({ status, overdue }: { status: TaskStatus; overdue?: boolean }) {
  const s = STATUS[status];
  const c = 2 * Math.PI * 6;
  return (
    <span className={`status inline-flex items-center gap-2 whitespace-nowrap text-sm font-medium ${s.cls}`}>
      <svg viewBox="0 0 16 16" className="size-4 -rotate-90" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden>
        <circle cx="8" cy="8" r="6" opacity="0.32" />
        <circle cx="8" cy="8" r="6" strokeDasharray={c} strokeDashoffset={c * (1 - s.lit)} />
      </svg>
      {overdue ? `${s.label}, overdue` : s.label}
    </span>
  );
}

/** The dial at any size: `lit` of its ticks are on, the last quarter being the chain's. */
export function TickRing({ lit, n = 48, className = "size-20", children, label }: { lit: number; n?: number; className?: string; children?: React.ReactNode; label?: string }) {
  return (
    <span className={`relative inline-grid shrink-0 place-items-center text-center ${className}`} role={label ? "img" : undefined} aria-label={label}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
        {Array.from({ length: n }, (_, i) => (
          <line
            key={i} className="tick" x1="50" y1="2" x2="50" y2={n > 60 ? 10 : 14} strokeWidth={n > 60 ? 1.3 : 2.6} transform={`rotate(${105 + (i * 360) / n} 50 50)`}
            data-on={i < lit * n ? (i >= n * 0.71 ? "chain" : "") : undefined} style={{ transitionDelay: `${(i % 12) * 18}ms` }}
          />
        ))}
      </svg>
      {children}
    </span>
  );
}

/** A status as the big ring, for the page of the thing itself. */
export function StatusRing({ status, className }: { status: TaskStatus; className?: string }) {
  const lit = { open: 0.02, assigned: 0.25, submitted: 0.6, revision: 0.45, approved: 1 }[status];
  return (
    <TickRing lit={lit} n={96} className={className} label={`Status: ${STATUS[status].label}`}>
      <span className="max-w-[7ch] text-xl font-medium lg:text-3xl leading-[1.05] tracking-[-0.03em]">{STATUS[status].label}</span>
    </TickRing>
  );
}

export const Arrow = () => (
  <svg viewBox="0 0 20 20" className="arr size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 10h13M11 5l5 5-5 5" />
  </svg>
);

const CATEGORY: Record<string, { label: string; cls: string }> = {
  development: { label: "Development", cls: "" },
  design: { label: "Design", cls: "" },
  writing: { label: "Writing", cls: "" },
  research: { label: "Research", cls: "" },
  marketing: { label: "Marketing", cls: "" },
  community: { label: "Community", cls: "" },
};

export function categoryLabel(c: string) {
  return CATEGORY[c]?.label ?? c;
}

export function CategoryTag({ category }: { category: string }) {
  const c = CATEGORY[category] ?? { label: category, cls: "" };
  return (
    <span className={`inline-flex items-center rounded-sm border border-rule px-1.5 py-0.5 text-xs font-medium text-ink-2 ${c.cls}`}>
      {c.label}
    </span>
  );
}

export function ModeTag({ mode }: { mode: "claim" | "apply" }) {
  return (
    <span className="rounded-sm border border-rule px-1.5 py-0.5 text-xs text-muted" title={mode === "claim" ? "First come, first served" : "Admins choose from applicants"}>
      {mode === "claim" ? "Claim" : "Apply"}
    </span>
  );
}

const EVIDENCE: Record<string, string> = { pr: "Pull request", repo: "Repository", design: "Design file", doc: "Document", report: "Report", other: "Link" };
export const EVIDENCE_KINDS = Object.keys(EVIDENCE) as (keyof typeof EVIDENCE)[];
export function evidenceLabel(k: string) {
  return EVIDENCE[k] ?? "Link";
}

export function EvidenceList({ evidence }: { evidence: { kind: string; url: string }[] }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {evidence.map((e) => (
        <li key={e.url} className="flex min-w-0 items-center gap-2 text-sm">
          <span className="shrink-0 text-xs text-muted">{evidenceLabel(e.kind)}</span>
          <a href={e.url} target="_blank" rel="noopener noreferrer" className="link measured flex min-h-11 min-w-0 items-center break-all text-ink-2 sm:min-h-0">
            {e.url.replace(/^https?:\/\//, "")}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function ProjectLogo({ name, url, size = "size-10" }: { name: string; url?: string; size?: string }) {
  if (url && /^https?:\/\//.test(url)) {
    // eslint-disable-next-line @next/next/no-img-element -- arbitrary project-supplied hosts
    return <img src={url} alt="" className={`${size} shrink-0 rounded-md border border-line bg-raised object-cover`} />;
  }
  const initials = name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-md border border-rule bg-paper-3 text-sm font-medium text-ink`} aria-hidden>
      {initials}
    </span>
  );
}

export function SkillChip({ skill, count }: { skill: string; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-rule bg-paper-3 px-2 py-0.5 text-xs text-ink-2">
      {skill}
      {count !== undefined && <span className="measured text-cool">×{count}</span>}
    </span>
  );
}

// A person: their handle when they have set one, else a short address.
export function Addr({ address, handle, className = "" }: { address: string; handle?: string; className?: string }) {
  if (!address) return <span className="text-muted">—</span>;
  return (
    <Link href={`/u/${address}`} className={`link text-sm ${handle ? "" : "font-mono"} ${className}`} title={address}>
      {handle ? `@${handle}` : shortAddr(address)}
    </Link>
  );
}

// Link to the realm's own gnoweb page for a record: the on-chain proof.
export function Proof({ sub, label = "Verify on Gno.land", example = false }: { sub: string; label?: string; example?: boolean }) {
  const { demo } = useOpenTask();
  if (demo || example) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-muted" title="Demo data: not on Gno.land">
        <ShieldIcon /> Demo record
      </span>
    );
  }
  return (
    <a href={proofURL(sub)} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-xs text-ok hover:underline">
      <ShieldIcon /> {label}
    </a>
  );
}

export function ShieldIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden>
      <path d="M8 1.5 2.5 3.5v4c0 3.3 2.3 5.9 5.5 7 3.2-1.1 5.5-3.7 5.5-7v-4L8 1.5Z" stroke="currentColor" strokeWidth="1.4" />
      <path d="m5.5 8 1.8 1.8L10.8 6.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Mark({ className = "size-7" }: { className?: string }) {
  // "OT" mark: an open ring (O) with a T rising through its gap.
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="6" fill="var(--color-brand)" />
      <path className="mark-ring" pathLength="1" d="M16 8.5a7.5 7.5 0 1 0 7.2 9.6" fill="none" stroke="var(--color-brand-ink)" strokeWidth="3" strokeLinecap="round" />
      <path d="M17 12h8M21 12v11" stroke="var(--color-brand-ink)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** A tick that draws itself when its parent turns `data-ok`. */
export const Tick = () => (
  <svg viewBox="0 0 20 20" className="drawn-tick size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4.5 10.5 8.5 14.5 15.5 6" pathLength="1" />
  </svg>
);

export function Skeleton({ className }: { className: string }) {
  return <div className={`skeleton ${className}`} aria-hidden />;
}

/** The amber band every page opens on: one very large title, then what you can do here. */
export function PageHead({ title, sub, action, above, beside, long = false, children }: {
  title: string; sub?: React.ReactNode; action?: React.ReactNode; above?: React.ReactNode; beside?: React.ReactNode; long?: boolean; children?: React.ReactNode;
}) {
  return (
    <header className="band on-amber">
      <div className="wrap">
        {above && <div className="band-above">{above}</div>}
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <div className="min-w-0 flex-1">
            <h1 className={long ? "band-title is-long" : "band-title"}>{title}</h1>
            {(sub || action) && (
              <div className="mt-7 flex flex-col items-start gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
                {sub && <div className="lead">{sub}</div>}
                {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
              </div>
            )}
          </div>
          {beside}
        </div>
        {children}
      </div>
    </header>
  );
}

/** Folder tabs: the chosen one is cut from the page below and stands up into the band. */
export function FolderTabs<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: { v: T; label: string; n?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="folders" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.v || "all"} role="tab" aria-selected={value === t.v} className="folder" onClick={() => onChange(t.v)}>
          {t.label}
          {t.n !== undefined && <span className="measured text-sm opacity-70">{t.n}</span>}
        </button>
      ))}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-6 border-y border-rule-2 py-10">
      <TickRing lit={0} className="size-16" />
      <div>
        <p className="text-title font-medium tracking-[-0.02em]">{title}</p>
        {children && <div className="mt-1 text-muted">{children}</div>}
      </div>
    </div>
  );
}

export function RowSkeletons({ n = 5 }: { n?: number }) {
  return <div className="board">{Array.from({ length: n }, (_, i) => <div key={i} className="border-b border-rule-2 py-7"><Skeleton className="h-12" /></div>)}</div>;
}

export function Avatar({ address, size = "size-11" }: { address: string; size?: string }) {
  // Deterministic identicon-style tile from the address, so every profile looks distinct.
  let h = 0;
  for (const c of address) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const cells = Array.from({ length: 9 }, (_, i) => (h >> i) & 1);
  return (
    <span className={`grid ${size} shrink-0 grid-cols-3 gap-0.5 rounded-md border border-rule bg-paper-3 p-1.5`} aria-hidden>
      {cells.map((on, i) => (
        <span key={i} className={`rounded-[1px] ${on ? "bg-accent" : ""}`} />
      ))}
    </span>
  );
}
