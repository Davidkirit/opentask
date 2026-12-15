import Link from "next/link";
import { nowUnix, relDays } from "@/lib/format";
import type { Project, Task } from "@/lib/types";
import { Arrow, StatusBadge, categoryLabel } from "./ui";

/** An opportunity on any board: what it is, where it stands, what it pays, how long is left. */
export function OpportunityRow({ task: t, project }: { task: Task; project?: Project }) {
  const how = t.status !== "open" ? "" : t.mode === "claim" ? "first to claim it" : t.applicants > 0 ? `project picks, ${t.applicants} applied` : "project picks";
  return (
    <Link
      href={`/opportunities/${t.id}`}
      className="board-row grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-6 lg:grid-cols-[minmax(0,1fr)_170px_110px_110px_28px] lg:gap-x-8"
    >
      <span className="name col-span-3 min-w-0 lg:col-span-1">
        <span className="ink block text-[length:var(--text-title)] font-medium leading-tight tracking-[-0.02em] text-ink">{t.title}</span>
        <span className="dim mt-1.5 block text-sm text-muted">{project?.name ?? "Project"}, {categoryLabel(t.category).toLowerCase()}{how && `, ${how}`}</span>
      </span>
      <StatusBadge status={t.status} overdue={t.overdue} />
      <span className="ink font-medium text-ink lg:text-right lg:text-lg">{t.reward || "No reward"}</span>
      <span className="measured dim text-sm text-cool lg:text-right">{t.deadline ? relDays(t.deadline, nowUnix()) : "No deadline"}</span>
      <span className="go hidden lg:block"><Arrow /></span>
    </Link>
  );
}
