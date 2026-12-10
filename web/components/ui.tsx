import Link from "next/link";
import { config, proofURL } from "@/lib/config";
import { shortAddr } from "@/lib/format";
import type { TaskStatus } from "@/lib/types";

const STATUS: Record<TaskStatus, { label: string; cls: string }> = {
  open: { label: "Open", cls: "text-st-open border-st-open/40 bg-st-open/10" },
  claimed: { label: "Claimed", cls: "text-st-claimed border-st-claimed/40 bg-st-claimed/10" },
  submitted: { label: "In review", cls: "text-st-submitted border-st-submitted/40 bg-st-submitted/10" },
  accepted: { label: "Accepted", cls: "text-st-accepted border-st-accepted/40 bg-st-accepted/10" },
  rejected: { label: "Changes requested", cls: "text-st-rejected border-st-rejected/40 bg-st-rejected/10" },
};

export function StatusBadge({ status, overdue }: { status: TaskStatus; overdue?: boolean }) {
  const s = STATUS[status];
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs font-medium ${s.cls}`}>
        <span className="size-1.5 rounded-full bg-current" aria-hidden />
        {s.label}
      </span>
      {overdue && <span className="rounded-sm border border-st-rejected/40 px-2 py-0.5 text-xs text-st-rejected">Overdue</span>}
    </span>
  );
}

const STEPS: { key: TaskStatus; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "claimed", label: "Claimed" },
  { key: "submitted", label: "Submitted" },
  { key: "accepted", label: "Accepted" },
];

export function Stepper({ status }: { status: TaskStatus }) {
  const reached = status === "rejected" ? 2 : STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="flex items-center gap-2 text-xs" aria-label="Task progress">
      {STEPS.map((s, i) => {
        const done = i <= reached;
        const isRejectedStep = status === "rejected" && i === 2;
        return (
          <li key={s.key} className="flex items-center gap-2">
            <span
              className={`flex items-center gap-1.5 rounded-sm px-2 py-1 font-medium ${
                isRejectedStep ? "bg-st-rejected/15 text-st-rejected" : done ? "bg-accent/15 text-accent" : "bg-raised text-muted"
              }`}
              aria-current={i === reached ? "step" : undefined}
            >
              <span className="font-mono">{i + 1}</span>
              {isRejectedStep ? "Changes requested" : s.label}
            </span>
            {i < STEPS.length - 1 && <span className={`h-px w-4 sm:w-8 ${i < reached ? "bg-accent/60" : "bg-line"}`} aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

export function SkillChip({ skill, count }: { skill: string; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-line bg-raised px-2 py-0.5 font-mono text-xs text-ink/85">
      {skill}
      {count !== undefined && <span className="text-accent">×{count}</span>}
    </span>
  );
}

export function Addr({ address, className = "" }: { address: string; className?: string }) {
  if (!address) return <span className="text-muted">—</span>;
  return (
    <Link href={`/u/${address}`} className={`link font-mono text-sm ${className}`} title={address}>
      {shortAddr(address)}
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
    <a href={proofURL(sub)} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-xs text-st-accepted hover:underline">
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
      <rect width="32" height="32" rx="6" fill="#5ab9fc" />
      <path d="M16 8.5a7.5 7.5 0 1 0 7.2 9.6" fill="none" stroke="#0a0d14" strokeWidth="3" strokeLinecap="round" />
      <path d="M17 12h8M21 12v11" stroke="#0a0d14" strokeWidth="3" strokeLinecap="round" />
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
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-muted">{sub}</p>}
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
  const hue = 185 + (h % 45); // stays in the blue-teal family, never violet
  const cells = Array.from({ length: 9 }, (_, i) => (h >> i) & 1);
  return (
    <span className={`grid ${size} shrink-0 grid-cols-3 gap-0.5 rounded-md bg-raised p-1.5`} aria-hidden>
      {cells.map((on, i) => (
        <span key={i} className="rounded-[1px]" style={{ background: on ? `hsl(${hue} 85% 66%)` : "transparent" }} />
      ))}
    </span>
  );
}
