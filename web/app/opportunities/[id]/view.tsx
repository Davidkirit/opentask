"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { WalletButton } from "@/components/Nav";
import { Who } from "@/components/Who";
import {
  CategoryTag, EVIDENCE_KINDS, Empty, EvidenceList, ModeTag, Proof, ProjectLogo, ShieldIcon, SkillChip, Skeleton,
  StatusBadge, Stepper, evidenceLabel,
} from "@/components/ui";
import { backend, encodeEvidence } from "@/lib/backend";
import { config } from "@/lib/config";
import { fmtDate, nowUnix, relDays } from "@/lib/format";
import { useOpenTask } from "@/lib/store";
import type { Evidence, EvidenceKind, Project, Task } from "@/lib/types";

const live = config.source === "chain";

// List data is light on the chain; the detail (applications, submissions) comes from GetTask.
function useDetail(id: number, base?: Task): Task | undefined {
  const { version } = useOpenTask();
  const [detail, setDetail] = useState<{ key: string; task: Task } | null>(null);
  const key = `${id}:${version}`;
  useEffect(() => {
    let alive = true;
    backend()
      .task(id)
      .then((t) => alive && setDetail({ key, task: t }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [id, key]);
  if (!base) return undefined;
  const d = detail?.key === key ? detail.task : null;
  return d ? { ...base, description: d.description, requirements: d.requirements, instructions: d.instructions, applications: d.applications, submissions: d.submissions } : base;
}

export function OpportunityPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useOpenTask();
  const task = useDetail(Number(id), data?.tasks[Number(id)]);

  if (!data)
    return (
      <div className="wrap py-12">
        <Skeleton className="mb-4 h-10 w-2/3" />
        <Skeleton className="h-64" />
      </div>
    );
  if (!task)
    return (
      <div className="wrap py-12">
        <Empty title="Opportunity not found">
          <Link href="/discover" className="link">Back to Discover</Link>
        </Empty>
      </div>
    );

  const project = data.projects[task.projectId];
  return (
    <div className="wrap py-12">
      <Link href="/discover" className="link text-sm text-muted">← Discover</Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <article className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/projects/${project.id}`} className="flex items-center gap-2 text-sm text-muted hover:text-ink">
              <ProjectLogo name={project.name} url={project.logoURL} size="size-7" />
              {project.name}
            </Link>
            <span className="font-mono text-sm text-muted">#{task.id}</span>
            <StatusBadge status={task.status} overdue={task.overdue} />
          </div>
          <h1 className="text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{task.title}</h1>
          <div data-tour="stepper" className="overflow-x-auto"><Stepper status={task.status} /></div>
          {task.description && <p className="whitespace-pre-line text-lg leading-relaxed text-ink/85">{task.description}</p>}
          <div className="flex flex-wrap gap-1.5">
            {task.skills.map((s) => <SkillChip key={s} skill={s} />)}
          </div>

          {task.requirements && (
            <div data-tour="criteria"><Block title="Requirements and acceptance criteria"><p className="whitespace-pre-line text-ink/90">{task.requirements}</p></Block></div>
          )}
          {task.instructions && (
            <Block title="How to submit"><p className="whitespace-pre-line text-ink/90">{task.instructions}</p></Block>
          )}
          {task.mode === "apply" && <Applications task={task} project={project} />}
          {task.submissions.length > 0 && <History task={task} />}
        </article>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div data-tour="facts" className="card divide-y divide-line">
            <Row k="Category"><CategoryTag category={task.category} /></Row>
            <Row k="How to take it">
              <span className="flex items-center gap-2"><ModeTag mode={task.mode} />{task.mode === "claim" ? "First come" : "Admins choose"}</span>
            </Row>
            <Row k="Reward"><span className="font-mono text-accent">{task.reward || "None"}</span></Row>
            <Row k="Deadline">
              {task.deadline ? (
                <span className={task.overdue ? "text-st-rejected" : ""}>
                  {fmtDate(task.deadline)} <span className="text-muted">({relDays(task.deadline, nowUnix())})</span>
                </span>
              ) : "None"}
            </Row>
            <Row k="Contributor"><Who address={task.contributor} /></Row>
            <Row k="Published">{fmtDate(task.createdAt)}</Row>
            {task.contribution >= 0 && (
              <Row k="Verified record">
                <Link href={`/c/${task.contribution}`} className="link inline-flex items-center gap-1.5 text-st-accepted"><ShieldIcon /> #{task.contribution}</Link>
              </Row>
            )}
            <div className="px-4 py-3"><Proof sub={`t/${task.id}`} label="See this record on Gno.land" /></div>
          </div>
          <div data-tour="actions"><Actions task={task} project={project} /></div>
        </aside>
      </div>
    </div>
  );
}

function Block({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-muted">{title}</h2>
        {action}
      </div>
      {children}
    </section>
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

function Applications({ task, project }: { task: Task; project: Project }) {
  const { account, act, tx } = useOpenTask();
  const canAssign = !!account && project.admins.includes(account) && task.status === "open";
  const list = [...task.applications].reverse();
  return (
    <Block title={`Applications (${task.applications.length})`}>
      {list.length === 0 ? (
        <p className="text-sm text-muted">No applications yet.</p>
      ) : (
        <ul className="card divide-y divide-line">
          {list.map((a) => (
            <li key={a.applicant + a.createdAt} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <Who address={a.applicant} />
                  <span className="text-xs text-muted">{fmtDate(a.createdAt)}</span>
                  {a.status !== "pending" && (
                    <span className={`text-xs ${a.status === "assigned" ? "text-st-accepted" : "text-muted"}`}>{a.status === "assigned" ? "Assigned" : "Not selected"}</span>
                  )}
                </p>
                {a.note && <p className="mt-1.5 text-sm text-ink/85">{a.note}</p>}
              </div>
              {canAssign && a.status === "pending" && (
                <button className="btn btn-primary h-9 shrink-0" disabled={tx.phase === "pending"} onClick={() => act("Assign contributor", "AssignTask", [String(task.id), a.applicant])}>
                  Assign
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Block>
  );
}

const DECISION: Record<string, { label: string; cls: string }> = {
  approve: { label: "Approved", cls: "text-st-accepted" },
  revise: { label: "Changes requested", cls: "text-st-claimed" },
  reject: { label: "Rejected", cls: "text-st-rejected" },
  "": { label: "Awaiting review", cls: "text-st-submitted" },
};

function History({ task }: { task: Task }) {
  return (
    <Block title="Submission history">
      <ol className="flex flex-col gap-3">
        {[...task.submissions].reverse().map((s, i) => {
          const d = DECISION[s.decision];
          return (
            <li key={s.createdAt} className="card flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted">#{task.submissions.length - i}</span>
                  <Who address={s.contributor} />
                  <span className="text-xs text-muted">{fmtDate(s.createdAt)}</span>
                </span>
                <span className={`text-xs font-medium ${d.cls}`}>{d.label}</span>
              </div>
              <EvidenceList evidence={s.evidence} />
              {s.note && <p className="text-sm text-muted">{s.note}</p>}
              {s.decision && (
                <div className="border-t border-line pt-3 text-sm">
                  {s.feedback && <p className="text-ink/90">&ldquo;{s.feedback}&rdquo;</p>}
                  <p className="mt-1 text-xs text-muted">
                    <Who address={s.reviewer} className="text-xs" />, {fmtDate(s.reviewedAt)}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </Block>
  );
}

function Actions({ task, project }: { task: Task; project: Project }) {
  const { account, act, tx, profile } = useOpenTask();
  const busy = tx.phase === "pending";
  const id = String(task.id);

  if (!account) {
    return (
      <Panel title={task.status === "open" ? "Interested?" : "Are you involved?"}>
        <p className="text-sm text-muted">
          {live ? "Connect your Adena wallet to take, submit or review." : "Pick a demo account to take, submit or review."}
        </p>
        <WalletButton full />
      </Panel>
    );
  }

  const isAdmin = project.admins.includes(account);
  const isContributor = account === task.contributor;

  if (isAdmin) {
    if (task.status === "submitted") {
      if (isContributor)
        return <Panel title="Waiting for another admin"><p className="text-sm text-muted">You can&rsquo;t verify your own work. Another admin of {project.name} has to review it.</p></Panel>;
      return <ReviewForm id={id} busy={busy} />;
    }
    if (task.status === "assigned" || task.status === "revision")
      return (
        <Panel title="Waiting on the contributor">
          <p className="text-sm text-muted">If the work has stalled, you can release it back to Discover.</p>
          <button className="btn btn-danger w-full" disabled={busy} onClick={() => act("Release opportunity", "ReleaseTask", [id])}>Release</button>
        </Panel>
      );
    if (task.status === "open" && task.mode === "apply")
      return <Panel title="Choose a contributor"><p className="text-sm text-muted">{task.applicants ? "Assign one of the applicants listed on this page." : "No pending applications yet."}</p></Panel>;
    return <Panel title={`You admin ${project.name}`}><p className="text-sm text-muted">Nothing needs your attention here.</p></Panel>;
  }

  if (task.status === "open") {
    const active = profile(account).activeTasks;
    if (task.overdue) return <Panel title="Closed"><p className="text-sm text-muted">The deadline has passed.</p></Panel>;
    if (task.mode === "apply") {
      const applied = task.applications.some((a) => a.applicant === account && a.status === "pending");
      if (applied) return <Panel title="Application sent"><p className="text-sm text-muted">An admin of {project.name} will choose a contributor.</p></Panel>;
      return <ApplyForm id={id} busy={busy} />;
    }
    return (
      <Panel title="Take this opportunity">
        <p className="text-sm text-muted">Claiming assigns it to you{live ? " on-chain" : ""}. You can hold up to 3 at once ({active} now).</p>
        <button className="btn btn-primary w-full" disabled={busy || active >= 3} onClick={() => act("Claim opportunity", "ClaimTask", [id])}>
          {active >= 3 ? "You hold 3 already" : "Claim it"}
        </button>
      </Panel>
    );
  }

  if (isContributor && (task.status === "assigned" || task.status === "revision")) {
    const last = task.submissions.at(-1);
    return <SubmitForm id={id} busy={busy} feedback={task.status === "revision" ? last?.feedback : undefined} />;
  }
  if (isContributor && task.status === "submitted")
    return <Panel title="In review"><p className="text-sm text-muted">An admin of {project.name} is reviewing your work.</p></Panel>;
  if (isContributor && task.status === "approved")
    return (
      <Panel title="Verified">
        <p className="text-sm text-muted">This contribution is now a verified record on your profile.</p>
        <Link href={`/c/${task.contribution}`} className="btn btn-ghost w-full">See the record</Link>
      </Panel>
    );
  return <Panel title="Taken"><p className="text-sm text-muted">Another contributor is working on this opportunity.</p></Panel>;
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card flex flex-col gap-4 p-5">
      <h2 className="text-lg font-medium">{title}</h2>
      {children}
    </div>
  );
}

function ApplyForm({ id, busy }: { id: string; busy: boolean }) {
  const { act } = useOpenTask();
  const [note, setNote] = useState("");
  return (
    <Panel title="Apply for this opportunity">
      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); act("Apply", "Apply", [id, note.trim()]); }}>
        <div>
          <label className="label" htmlFor="note">Why you ({note.length}/500)</label>
          <textarea id="note" rows={3} maxLength={500} className="field" placeholder="Relevant work, how you would approach it" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <button className="btn btn-primary w-full" disabled={busy}>Send application</button>
      </form>
    </Panel>
  );
}

const validURL = (u: string) => /^https?:\/\/\S+$/.test(u.trim());

function SubmitForm({ id, busy, feedback }: { id: string; busy: boolean; feedback?: string }) {
  const { act } = useOpenTask();
  const [rows, setRows] = useState<Evidence[]>([{ kind: "pr", url: "" }]);
  const [note, setNote] = useState("");
  const filled = rows.filter((r) => r.url.trim());
  const valid = filled.length > 0 && filled.every((r) => validURL(r.url));
  const set = (i: number, patch: Partial<Evidence>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <Panel title={feedback ? "Resubmit your work" : "Submit your work"}>
      {feedback && (
        <p className="border-l-2 border-st-claimed pl-3 text-sm text-ink/90">
          <span className="block text-xs text-muted">Changes requested</span>&ldquo;{feedback}&rdquo;
        </p>
      )}
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (valid && (await act(feedback ? "Resubmit work" : "Submit work", "SubmitWork", [id, encodeEvidence(filled), note.trim()]))) {
            setRows([{ kind: "pr", url: "" }]);
            setNote("");
          }
        }}
      >
        <fieldset className="flex flex-col gap-2">
          <legend className="label">Evidence links</legend>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[7.5rem_1fr] gap-2">
              <label className="sr-only" htmlFor={`kind-${i}`}>Kind of evidence {i + 1}</label>
              <select id={`kind-${i}`} className="field" value={r.kind} onChange={(e) => set(i, { kind: e.target.value as EvidenceKind })}>
                {EVIDENCE_KINDS.map((k) => <option key={k} value={k}>{evidenceLabel(k)}</option>)}
              </select>
              <label className="sr-only" htmlFor={`url-${i}`}>Link {i + 1}</label>
              <input id={`url-${i}`} className="field font-mono" placeholder="https://" value={r.url} onChange={(e) => set(i, { url: e.target.value })} />
            </div>
          ))}
          {rows.length < 5 && (
            <button type="button" className="link self-start text-sm text-muted" onClick={() => setRows((rs) => [...rs, { kind: "doc", url: "" }])}>
              Add another link
            </button>
          )}
        </fieldset>
        <div>
          <label className="label" htmlFor="sub-note">Note for the reviewer (optional)</label>
          <textarea id="sub-note" rows={2} maxLength={1000} className="field" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <button className="btn btn-primary w-full" disabled={busy || !valid}>{feedback ? "Resubmit work" : "Submit work"}</button>
      </form>
      <button className="link self-start text-sm text-muted" disabled={busy} onClick={() => act("Release opportunity", "ReleaseTask", [id])}>
        Give this opportunity back
      </button>
    </Panel>
  );
}

function ReviewForm({ id, busy }: { id: string; busy: boolean }) {
  const { act } = useOpenTask();
  const [feedback, setFeedback] = useState("");
  const fb = feedback.trim();
  return (
    <Panel title="Review the submission">
      <div>
        <label className="label" htmlFor="fb">Feedback for the contributor</label>
        <textarea id="fb" rows={3} className="field" placeholder="Required when asking for changes or rejecting" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
      </div>
      <button className="btn btn-primary w-full" disabled={busy} onClick={() => act("Approve work", "Review", [id, "approve", fb])}>
        Approve and verify
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-ghost" disabled={busy || !fb} onClick={() => act("Request changes", "Review", [id, "revise", fb])}>Request changes</button>
        <button className="btn btn-danger" disabled={busy || !fb} onClick={() => act("Reject work", "Review", [id, "reject", fb])}>Reject</button>
      </div>
      <p className="text-xs text-muted">
        Approving writes a contribution record{live ? " to Gno.land" : ""}. Rejecting reopens the opportunity for someone else.
      </p>
    </Panel>
  );
}
