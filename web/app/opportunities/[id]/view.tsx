"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { WalletButton } from "@/components/Nav";
import { Who } from "@/components/Who";
import {
  EVIDENCE_KINDS, Empty, EvidenceList, PageHead, Proof, RowSkeletons, ShieldIcon, StatusRing, categoryLabel, evidenceLabel, Tick,
} from "@/components/ui";
import { backend, encodeEvidence } from "@/lib/backend";
import { fmtDate, nowUnix, relDays } from "@/lib/format";
import { useOpenTask } from "@/lib/store";
import type { Evidence, EvidenceKind, Project, Task } from "@/lib/types";

// List data is light on the chain; the detail (applications, submissions) comes from GetTask.
function useDetail(id: number, base?: Task): Task | undefined {
  const { version, demo } = useOpenTask();
  const [detail, setDetail] = useState<{ key: string; task: Task } | null>(null);
  const key = `${demo}:${id}:${version}`;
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
  const { data, name } = useOpenTask();
  const task = useDetail(Number(id), data?.tasks[Number(id)]);

  if (!data) return <><PageHead long title="Opportunity" /><div className="wrap page-body"><RowSkeletons n={3} /></div></>;
  if (!task)
    return (
      <><PageHead title="Not found" /><div className="wrap page-body"><Empty title="There is no opportunity here"><Link href="/discover" className="link">Back to Discover</Link></Empty></div></>
    );

  const project = data.projects[task.projectId];
  return (
    <>
      <PageHead
        long
        title={task.title}
        above={<><Link href="/discover" className="underline underline-offset-4">Discover</Link><span aria-hidden>/</span><Link href={`/projects/${project.id}`} className="underline underline-offset-4">{project.name}</Link></>}
        sub={task.description && <p className="whitespace-pre-line">{task.description}</p>}
        beside={<span data-tour="stepper" className="inline-grid self-start lg:self-center"><StatusRing key={task.status} status={task.status} className="size-44 lg:size-64" /></span>}
      >
        <dl data-tour="facts" className="facts">
          <div><dt>Reward</dt><dd>{task.reward || "None"}</dd></div>
          <div><dt>{task.overdue ? "Overdue" : "Due"}</dt><dd>{task.deadline ? <>{relDays(task.deadline, nowUnix())}<small>{fmtDate(task.deadline)}</small></> : "No deadline"}</dd></div>
          <div><dt>Who gets it</dt><dd>{task.contributor ? <Link href={`/u/${task.contributor}`} className="underline decoration-2 underline-offset-4">{name(task.contributor)}</Link> : task.mode === "claim" ? "First to claim" : "Project picks"}</dd></div>
          <div><dt>Field</dt><dd>{categoryLabel(task.category)}<small>{task.skills.join(", ")}</small></dd></div>
        </dl>
      </PageHead>
      <div className="wrap page-body grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <article className="order-2 flex min-w-0 flex-col gap-14 lg:order-1">
          {task.requirements && (
            <div data-tour="criteria"><Block title="What counts as done"><p className="max-w-[60ch] whitespace-pre-line text-[length:var(--text-lead)] leading-snug text-ink-2">{task.requirements}</p></Block></div>
          )}
          {task.instructions && <Block title="How to submit"><p className="max-w-[60ch] whitespace-pre-line text-[length:var(--text-lead)] leading-snug text-ink-2">{task.instructions}</p></Block>}
          {task.mode === "apply" && <Applications task={task} project={project} />}
          {task.submissions.length > 0 && <History task={task} />}
          <p className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm text-muted">
            <span>Published {fmtDate(task.createdAt)}</span>
            {task.contribution >= 0 && <Link href={`/c/${task.contribution}`} className="link inline-flex items-center gap-1.5 text-ok"><ShieldIcon /> Verified record #{task.contribution}</Link>}
            <Proof sub={`t/${task.id}`} label="See this on Gno.land" />
          </p>
        </article>
        <aside className="order-1 lg:sticky lg:top-28 lg:order-2 lg:self-start">
          <div data-tour="actions" key={task.status} className="swap-in"><Actions task={task} project={project} /></div>
        </aside>
      </div>
    </>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="section-title is-small">{title}</h2>
      {children}
    </section>
  );
}

function Applications({ task, project }: { task: Task; project: Project }) {
  const { account, act, tx } = useOpenTask();
  const canAssign = !!account && project.admins.includes(account) && task.status === "open";
  const list = [...task.applications].reverse();
  return (
    <Block title={task.applications.length === 1 ? "1 applicant" : `${task.applications.length} applicants`}>
      {list.length === 0 ? (
        <p className="text-sm text-muted">No applications yet.</p>
      ) : (
        <ul className="board">
          {list.map((a) => (
            <li key={a.applicant + a.createdAt} className="flex flex-col gap-3 border-b border-rule-2 py-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <Who address={a.applicant} />
                  <span className="text-xs text-muted">{fmtDate(a.createdAt)}</span>
                  {a.status !== "pending" && (
                    <span className={`text-xs ${a.status === "assigned" ? "text-st-accepted" : "text-muted"}`}>{a.status === "assigned" ? "Assigned" : "Not selected"}</span>
                  )}
                </p>
                {a.note && <p className="mt-2 max-w-[60ch] text-ink-2">{a.note}</p>}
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
    <Block title="What happened so far">
      <ol className="board">
        {[...task.submissions].reverse().map((s) => {
          const d = DECISION[s.decision];
          return (
            <li key={s.createdAt} className="grid gap-x-8 gap-y-4 border-b border-rule-2 py-7 md:grid-cols-[11rem_minmax(0,1fr)]">
              <div>
                <p className={`text-lg font-medium ${d.cls}`}>{d.label}</p>
                <p className="measured mt-1 text-sm text-cool">{fmtDate(s.decision ? s.reviewedAt : s.createdAt)}</p>
              </div>
              <div className="flex min-w-0 flex-col gap-3">
                {s.feedback && <p className="text-[length:var(--text-lead)] leading-snug">&ldquo;{s.feedback}&rdquo;</p>}
                {s.decision && <p className="text-sm text-muted">Reviewed by <Who address={s.reviewer} /></p>}
                <EvidenceList evidence={s.evidence} />
                <p className="text-sm text-muted">{s.note ? <>{s.note} </> : null}Sent by <Who address={s.contributor} /> on {fmtDate(s.createdAt)}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Block>
  );
}

function Actions({ task, project }: { task: Task; project: Project }) {
  const { account, act, tx, profile, demo } = useOpenTask();
  const busy = tx.phase === "pending";
  const id = String(task.id);

  if (!account) {
    return (
      <Panel title={task.status === "open" ? "Interested?" : "Are you involved?"}>
        <p className="text-sm text-muted">
          {!demo ? "Connect your Adena wallet to take, submit or review." : "Pick a demo account to take, submit or review."}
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
        return <Panel title="Waiting for another admin"><p className="text-muted">You can&rsquo;t verify your own work. Another admin of {project.name} has to review it.</p></Panel>;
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
        <p className="text-sm text-muted">Claiming assigns it to you{demo ? "" : " on-chain"}. You can hold up to 3 at once ({active} now).</p>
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
    <div className="card panel flex flex-col gap-5">
      <h2 className="text-[length:var(--text-title)]">{title}</h2>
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
  const [left, setLeft] = useState<Set<number>>(new Set());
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
            setLeft(new Set());
          }
        }}
      >
        <fieldset className="flex flex-col gap-2">
          <legend className="label">Evidence links</legend>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[9.25rem_1fr] gap-2">
              <label className="sr-only" htmlFor={`kind-${i}`}>Kind of evidence {i + 1}</label>
              <select id={`kind-${i}`} className="field" value={r.kind} onChange={(e) => set(i, { kind: e.target.value as EvidenceKind })}>
                {EVIDENCE_KINDS.map((k) => <option key={k} value={k}>{evidenceLabel(k)}</option>)}
              </select>
              <label className="sr-only" htmlFor={`url-${i}`}>Link {i + 1}</label>
              <span className="field-wrap" data-ok={validURL(r.url) || undefined}>
                <input id={`url-${i}`} className="field font-mono" placeholder="https://" aria-invalid={left.has(i) && !!r.url.trim() && !validURL(r.url)} aria-describedby={`url-err-${i}`} value={r.url} onBlur={() => setLeft((x) => new Set(x).add(i))} onChange={(e) => set(i, { url: e.target.value })} />
                <Tick />
              </span>
              <p id={`url-err-${i}`} className="field-error col-span-2">{left.has(i) && r.url.trim() && !validURL(r.url) ? "Links start with https:// and have no spaces." : ""}</p>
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
  const { act, demo } = useOpenTask();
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
        Approving writes a contribution record{demo ? "" : " to Gno.land"}. Rejecting reopens the opportunity for someone else.
      </p>
    </Panel>
  );
}
