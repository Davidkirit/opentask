import Link from "next/link";
import { nowUnix, relDays } from "@/lib/format";
import type { Project, Task } from "@/lib/types";
import { CategoryTag, ModeTag, ProjectLogo, SkillChip, StatusBadge } from "./ui";

export function OpportunityCard({ task, project }: { task: Task; project?: Project }) {
  return (
    <Link href={`/opportunities/${task.id}`} className="card-link flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2.5">
          <ProjectLogo name={project?.name ?? "?"} url={project?.logoURL} size="size-7" />
          <span className="truncate text-sm text-muted">{project?.name ?? "—"}</span>
        </span>
        <StatusBadge status={task.status} overdue={task.overdue} />
      </div>
      <h3 className="text-base font-medium leading-snug">{task.title}</h3>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <CategoryTag category={task.category} />
        <ModeTag mode={task.mode} />
        {task.status === "open" && task.mode === "apply" && task.applicants > 0 && (
          <span className="text-xs text-muted">
            {task.applicants} applicant{task.applicants === 1 ? "" : "s"}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {task.skills.map((s) => (
          <SkillChip key={s} skill={s} />
        ))}
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-sm">
        <span className="font-mono text-accent">{task.reward || "No reward"}</span>
        <span className="text-xs text-muted">{task.deadline ? `Due ${relDays(task.deadline, nowUnix())}` : "No deadline"}</span>
      </div>
    </Link>
  );
}
