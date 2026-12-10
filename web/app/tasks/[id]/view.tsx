"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { WalletButton } from "@/components/Nav";
import { Addr, Empty, Proof, SkillChip, Skeleton, StatusBadge, Stepper } from "@/components/ui";
import { config } from "@/lib/config";
import { fmtDate, nowUnix, relDays } from "@/lib/format";
import { useOpenTask } from "@/lib/store";
import type { Project, Task } from "@/lib/types";

export function TaskPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useOpenTask();
  const task = data?.tasks[Number(id)];

  if (!data)
    return (
      <div className="mx-auto max-w-6xl px-5 py-12">
        <Skeleton className="mb-4 h-10 w-2/3" />
        <Skeleton className="h-64" />
      </div>
    );
  if (!task)
    return (
      <div className="mx-auto max-w-6xl px-5 py-12">
        <Empty title="Task not found">
          <Link href="/tasks" className="link">Back to the task board</Link>
        </Empty>
      </div>
    );

  const project = data.projects[task.projectId];
  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <Link href="/tasks" className="link text-sm text-muted">← Task board</Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <article className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/projects/${project.id}`} className="link font-mono text-sm text-muted">{project.name}</Link>
            <span className="font-mono text-sm text-muted">#{task.id}</span>
            <StatusBadge status={task.status} overdue={task.overdue} />
          </div>
          <h1 className="text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{task.title}</h1>
          <div className="overflow-x-auto"><Stepper status={task.status} /></div>
          <p className="whitespace-pre-line text-lg leading-relaxed text-ink/85">{task.description}</p>
          <div className="flex flex-wrap gap-1.5">
            {task.skills.map((s) => <SkillChip key={s} skill={s} />)}
          </div>

          {(task.workURL || task.feedback) && (
            <div className="card flex flex-col gap-4 p-5">
              {task.workURL && (
                <div>
                  <p className="label">Submitted work</p>
                  <a href={task.workURL} target="_blank" rel="noopener" className="link break-all font-mono text-sm text-accent">{task.workURL}</a>
                  <p className="mt-1 text-xs text-muted">{fmtDate(task.submittedAt)}</p>
                </div>
              )}
              {task.feedback && (
                <div>
                  <p className="label">Maintainer feedback</p>
                  <p className={task.status === "rejected" ? "text-st-rejected" : "text-ink/90"}>&ldquo;{task.feedback}&rdquo;</p>
                </div>
              )}
            </div>
          )}
        </article>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card divide-y divide-line">
            <Row k="Reward"><span className="font-mono text-accent">{task.reward || "None"}</span></Row>
            <Row k="Deadline">
              {task.deadline ? (
                <span className={task.overdue ? "text-st-rejected" : ""}>
                  {fmtDate(task.deadline)} <span className="text-muted">({relDays(task.deadline, nowUnix())})</span>
                </span>
              ) : "None"}
            </Row>
            <Row k="Maintainer"><Addr address={project.maintainer} /></Row>
            <Row k="Contributor"><Addr address={task.contributor} /></Row>
            <Row k="Published">{fmtDate(task.createdAt)}</Row>
            <div className="px-4 py-3"><Proof sub={`t/${task.id}`} label="Verify this record on Gno.land" /></div>
          </div>
          <Actions task={task} project={project} />
        </aside>
      </div>
    </div>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
      <span className="text-muted">{k}</span>
      <span className="text-right">{children}</span>
    </div>
  );
}

function Actions({ task, project }: { task: Task; project: Project }) {
  const { account, act, tx, profile } = useOpenTask();
  const busy = tx.phase === "pending";
  const isMaintainer = account === project.maintainer;
  const isAssignee = !!account && account === task.contributor;
  const id = String(task.id);

  if (!account) {
    return (
      <Panel title={task.status === "open" ? "Want this task?" : "Are you involved?"}>
        <p className="text-sm text-muted">
          {config.source === "mock"
            ? "Pick a demo account to claim, submit or review."
            : "Connect your Adena wallet to claim, submit or review."}
        </p>
        <WalletButton full />
      </Panel>
    );
  }

  if (isMaintainer) {
    if (task.status === "submitted") return <ReviewForm id={id} busy={busy} />;
    if (task.status === "accepted" && !task.endorsed) return <EndorseForm id={id} busy={busy} />;
    if (task.status === "claimed" || task.status === "rejected")
      return (
        <Panel title="Waiting on the contributor">
          <p className="text-sm text-muted">If the task has stalled, you can release it back to the board.</p>
          <button className="btn btn-danger w-full" disabled={busy} onClick={() => act("Release task", "ReleaseTask", [id])}>Release task</button>
        </Panel>
      );
    return <Panel title="You maintain this project"><p className="text-sm text-muted">Nothing needs your attention on this task.</p></Panel>;
  }

  if (task.status === "open") {
    const active = profile(account).activeClaims;
    return (
      <Panel title="Claim this task">
        <p className="text-sm text-muted">Claiming assigns it to you{config.source === "chain" ? " on-chain" : ""}. You can hold up to 3 tasks at once ({active} now).</p>
        <button className="btn btn-primary w-full" disabled={busy || task.overdue} onClick={() => act("Claim task", "ClaimTask", [id])}>
          {task.overdue ? "Deadline passed" : "Claim task"}
        </button>
      </Panel>
    );
  }

  if (isAssignee && (task.status === "claimed" || task.status === "rejected")) return <SubmitForm id={id} busy={busy} again={task.status === "rejected"} />;
  if (isAssignee && task.status === "submitted")
    return <Panel title="Submitted"><p className="text-sm text-muted">The maintainer is reviewing your work.</p></Panel>;
  if (isAssignee && task.status === "accepted")
    return (
      <Panel title="Accepted">
        <p className="text-sm text-muted">This contribution is now part of your {config.source === "chain" ? "on-chain " : ""}profile.</p>
        <Link href={`/u/${account}`} className="btn btn-ghost w-full">View my profile</Link>
      </Panel>
    );
  return <Panel title="Already taken"><p className="text-sm text-muted">Another contributor is working on this task.</p></Panel>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card flex flex-col gap-4 p-5">
      <h2 className="font-medium">{title}</h2>
      {children}
    </div>
  );
}

function SubmitForm({ id, busy, again }: { id: string; busy: boolean; again: boolean }) {
  const { act } = useOpenTask();
  const [url, setUrl] = useState("");
  const valid = /^https?:\/\/\S+$/.test(url.trim());
  return (
    <Panel title={again ? "Resubmit your work" : "Submit your work"}>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (valid && (await act(again ? "Resubmit work" : "Submit work", "SubmitWork", [id, url.trim()]))) setUrl("");
        }}
      >
        <div>
          <label className="label" htmlFor="work">Link to the pull request, commit or doc</label>
          <input id="work" className="field font-mono" placeholder="https://github.com/org/repo/pull/123" value={url} onChange={(e) => setUrl(e.target.value)} />
        </div>
        <button className="btn btn-primary w-full" disabled={busy || !valid}>{again ? "Resubmit work" : "Submit work"}</button>
      </form>
      <button className="link self-start text-sm text-muted" disabled={busy} onClick={() => act("Release task", "ReleaseTask", [id])}>
        Give this task back
      </button>
    </Panel>
  );
}

function ReviewForm({ id, busy }: { id: string; busy: boolean }) {
  const { act } = useOpenTask();
  const [feedback, setFeedback] = useState("");
  return (
    <Panel title="Review the submission">
      <div>
        <label className="label" htmlFor="fb">Feedback for the contributor</label>
        <textarea id="fb" rows={3} className="field" placeholder="What was good, or what needs to change" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-danger" disabled={busy || !feedback.trim()} onClick={() => act("Request changes", "Review", [id, "false", feedback.trim()])}>
          Request changes
        </button>
        <button className="btn btn-primary" disabled={busy} onClick={() => act("Accept work", "Review", [id, "true", feedback.trim()])}>
          Accept work
        </button>
      </div>
      <p className="text-xs text-muted">Accepting adds this task and its skills to the contributor&rsquo;s {config.source === "chain" ? "on-chain " : ""}profile.</p>
    </Panel>
  );
}

function EndorseForm({ id, busy }: { id: string; busy: boolean }) {
  const { act } = useOpenTask();
  const [note, setNote] = useState("");
  return (
    <Panel title="Endorse this contributor">
      <p className="text-sm text-muted">A short public note that appears on their profile. One per task.</p>
      <div>
        <label className="label" htmlFor="note">Endorsement ({note.length}/280)</label>
        <textarea id="note" rows={3} maxLength={280} className="field" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <button className="btn btn-primary w-full" disabled={busy || !note.trim()} onClick={() => act("Endorse", "Endorse", [id, note.trim()])}>
        Publish endorsement
      </button>
    </Panel>
  );
}
