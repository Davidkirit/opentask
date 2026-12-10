import Link from "next/link";
import { nowUnix, relDays } from "@/lib/format";
import type { Project, Task } from "@/lib/types";
import { SkillChip, StatusBadge } from "./ui";

export function TaskCard({ task, project }: { task: Task; project?: Project }) {
  return (
    <Link href={`/tasks/${task.id}`} className="card-link flex flex-col gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-xs text-muted">
          {project?.name ?? "—"} · #{task.id}
        </span>
        <StatusBadge status={task.status} overdue={task.overdue} />
      </div>
      <h3 className="text-base font-medium leading-snug">{task.title}</h3>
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
