import Link from "next/link";
import { config, proofURL } from "@/lib/config";
import { shortAddr } from "@/lib/format";
import type { TaskStatus } from "@/lib/types";

const STATUS: Record<TaskStatus, { label: string; cls: string }> = {
  open: { label: "Open", cls: "text-cool border-cool/40 bg-cool-soft" },
  assigned: { label: "In progress", cls: "text-accent border-accent/40 bg-accent-soft" },
  submitted: { label: "In review", cls: "text-ink-2 border-rule-2 bg-paper-3" },
  revision: { label: "Revision requested", cls: "text-bad border-bad/40 bg-bad-soft" },
  approved: { label: "Verified", cls: "text-ok border-ok/40 bg-ok-soft" },
};

export function StatusBadge({ status, overdue }: { status: TaskStatus; overdue?: boolean }) {
  const s = STATUS[status];
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${s.cls}`}>
        {s.label}
      </span>
      {overdue && <span className="rounded-sm border border-bad/40 bg-bad-soft px-2 py-0.5 text-xs font-medium text-bad">Overdue</span>}
    </span>
  );
}

const STEPS: { key: TaskStatus; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "assigned", label: "In progress" },
  { key: "submitted", label: "In review" },
  { key: "approved", label: "Verified" },
];

export function Stepper({ status }: { status: TaskStatus }) {
  const reached = status === "revision" ? 2 : STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="flex items-center gap-2 text-xs" aria-label="Progress">
      {STEPS.map((s, i) => {
        const done = i <= reached;
        const isRevision = status === "revision" && i === 2;
        return (
          <li key={s.key} className="flex items-center gap-2">
            <span
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-sm px-2 py-1 font-medium ${
                isRevision ? "bg-bad-soft text-bad" : i === reached ? "bg-accent-soft text-accent" : done ? "bg-paper-3 text-ink-2" : "bg-paper-3 text-muted"
              }`}
              aria-current={i === reached ? "step" : undefined}
            >
              <span className="measured">{i + 1}</span>
              {isRevision ? "Revision requested" : s.label}
            </span>
            {i < STEPS.length - 1 && <span className={`h-px w-4 sm:w-8 ${i < reached ? "bg-rule-2" : "bg-rule"}`} aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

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
export function Proof({ sub, label = "Verify on Gno.land" }: { sub: string; label?: string }) {
  if (config.source === "mock") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-muted" title="Demo data: connect a chain to verify records">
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
      <path d="M16 8.5a7.5 7.5 0 1 0 7.2 9.6" fill="none" stroke="var(--color-brand-ink)" strokeWidth="3" strokeLinecap="round" />
      <path d="M17 12h8M21 12v11" stroke="var(--color-brand-ink)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Skeleton({ className }: { className: string }) {
  return <div className={`skeleton ${className}`} aria-hidden />;
}

export function PageHead({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        {sub && <p className="lead mt-3 text-ink-2">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="text-sm text-muted">{children}</div>}
    </div>
  );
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
