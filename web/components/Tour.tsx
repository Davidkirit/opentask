"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

// The guide: a pointer that glides to each part of the page, lights it up and says what it does.
// Steps name their target by selector; a step whose target is not on screen (a phone layout, a
// signed-in view) is skipped, so every page tour still makes sense in every state.

type Step = { sel: string; title: string; body: string };
type PageTour = { steps: Step[]; next?: { href: string; label: string } };

const NAV: Step[] = [
  { sel: 'header a[href="/discover"]', title: "Discover", body: "Every open opportunity from every project. Browsing needs no wallet." },
  { sel: 'header a[href="/talent"]', title: "Talent", body: "Contributors ranked by what projects have verified, not by what they claim." },
  { sel: '[data-tour="wallet"]', title: "Your wallet is your account", body: "Pick a demo account here to claim, submit or review. No email, no password." },
];

function tourFor(path: string): PageTour {
  if (path === "/")
    return {
      steps: [
        { sel: "main h1 > span", title: "What OpenTask is", body: "Projects post real work. When an admin approves yours, it becomes a record on Gno.land that nobody can fake." },
        { sel: '[data-tour="record"]', title: "A record, start to finish", body: "Turn the ring to replay it. Every claim, submission, rejection and approval is kept, with the feedback." },
        { sel: 'main a.btn[href="/discover"]', title: "Start here", body: "Find an opportunity that fits your skills and claim it, or apply when the project picks." },
        { sel: '[data-tour="index"]', title: "Open right now", body: "The live board: category, how to take it, reward and how long is left." },
        ...NAV,
      ],
      next: { href: "/discover", label: "On to Discover" },
    };
  if (path.startsWith("/discover"))
    return {
      steps: [
        { sel: '[role="tablist"][aria-label="Category"]', title: "Pick a category", body: "Development, design or writing. The number is how many match." },
        { sel: "#q", title: "Search", body: "Titles, skills and project names all match." },
        { sel: "#status", title: "Filter by status", body: "Open work you can take now, or work already in progress and verified." },
        { sel: "main a.board-row", title: "An opportunity", body: "Project, reward and deadline at a glance. Open it to see the criteria and take it." },
        { sel: 'main a[href="/dashboard?tab=projects"]', title: "Running a project?", body: "Register it and publish your own opportunities from the dashboard." },
      ],
      next: { href: "/opportunities/5", label: "On to a task" },
    };
  if (path.startsWith("/opportunities/"))
    return {
      steps: [
        { sel: '[data-tour="stepper"]', title: "Where it stands", body: "The ring fills as work moves from open to in progress, in review and verified." },
        { sel: '[data-tour="criteria"]', title: "What counts as done", body: "The acceptance criteria the admin reviews against. Read these before you start." },
        { sel: '[data-tour="facts"]', title: "The terms", body: "Reward, deadline, and whether it is first come or the admins choose." },
        { sel: '[data-tour="actions"]', title: "Take it", body: "Claim, submit evidence, or review, depending on who you are. You hold up to three at a time." },
      ],
      next: { href: "/talent", label: "On to Talent" },
    };
  if (path.startsWith("/talent"))
    return {
      steps: [
        { sel: "main #skill", title: "Search by proven skill", body: "Only skills earned through approved work count here." },
        { sel: "main #proj", title: "Verified by whom", body: "Narrow to people a project you trust has already approved." },
        { sel: "main a.person", title: "A contributor", body: "Proven skills with counts, how many records, and which projects verified them." },
      ],
      next: { href: "/dashboard", label: "On to Dashboard" },
    };
  if (path.startsWith("/u/"))
    return {
      steps: [
        { sel: "main h1", title: "A public profile", body: "Anyone can open it. No login needed to check someone's work." },
        { sel: "main dl", title: "The numbers", body: "Counted from verified records only." },
        { sel: '[data-tour="verified"]', title: "Verified work", body: "Each record links to the task, the evidence and the admin who approved it." },
      ],
    };
  if (path.startsWith("/dashboard"))
    return {
      steps: [
        { sel: '[role="tablist"][aria-label="Dashboard"]', title: "Two sides", body: "Your work as a contributor, and the projects you run." },
        { sel: "main [data-tour=accounts]", title: "Choose who you are", body: "A newcomer starts from nothing; the Realmkit admin has a submission waiting for review." },
        ...NAV.slice(0, 2),
      ],
    };
  return { steps: NAV };
}

// One tour at a time, startable from anywhere (the nav, the footer, the first-visit prompt).
const listeners = new Set<() => void>();
let running = false;
const PENDING = "opentask:tour-next";
export const TOURED = "opentask:toured";
export function startTour() {
  running = true;
  localStorage.setItem(TOURED, "1");
  listeners.forEach((l) => l());
}
function stopTour() {
  running = false;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

const visible = (el: Element | null): el is HTMLElement => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
};
const find = (sel: string) => Array.from(document.querySelectorAll(sel)).find(visible) ?? null;

type Box = { x: number; y: number; w: number; h: number };

export function Tour() {
  const path = usePathname();
  const router = useRouter();
  const on = useSyncExternalStore(subscribe, () => running, () => false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [arrived, setArrived] = useState(0);
  const next = useRef<HTMLButtonElement>(null);
  const tour = tourFor(path);

  // Arriving from another page's "Continue" starts this page's tour once its content is there.
  useEffect(() => {
    if (sessionStorage.getItem(PENDING) === path) {
      sessionStorage.removeItem(PENDING);
      startTour();
    }
  }, [path]);

  // Wait for the page's data, then keep the steps whose targets are really on screen.
  useEffect(() => {
    if (!on) return;
    let tries = 0;
    const t = setInterval(() => {
      const found = tour.steps.filter((s) => find(s.sel));
      if (found.length && (find(tour.steps[0].sel) || ++tries > 8)) {
        clearInterval(t);
        setSteps(found);
        setI(0);
      } else if (++tries > 40) {
        clearInterval(t);
        stopTour();
      }
    }, 100);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, path]);

  const step = on ? steps[i] : undefined;

  // Bring the target into view, then follow it while the page scrolls or resizes.
  useLayoutEffect(() => {
    if (!step) return;
    const el = find(step.sel);
    if (!el) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const r0 = el.getBoundingClientRect();
    if (r0.top < 90 || r0.bottom > innerHeight - 200) el.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    let raf = 0;
    let last = "";
    const track = () => {
      const r = el.getBoundingClientRect();
      const key = `${r.x|0},${r.y|0},${r.width|0},${r.height|0}`;
      if (key !== last) {
        last = key;
        setBox({ x: r.x, y: r.y, w: r.width, h: r.height });
      }
      raf = requestAnimationFrame(track);
    };
    track();
    // the click lands once the pointer has had time to travel
    const land = setTimeout(() => setArrived((n) => n + 1), calm ? 0 : 620);
    next.current?.focus({ preventScroll: true });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(land);
    };
  }, [step]);

  const close = useCallback(() => {
    stopTour();
    setSteps([]);
    setBox(null);
  }, []);
  const last = i === steps.length - 1;
  const forward = useCallback(() => {
    if (!last) return setI((n) => n + 1);
    close();
    if (tour.next) {
      sessionStorage.setItem(PENDING, tour.next.href);
      router.push(tour.next.href);
    }
  }, [last, close, tour.next, router]);

  useEffect(() => {
    if (!step) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") forward();
      if (e.key === "ArrowLeft") setI((n) => Math.max(0, n - 1));
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [step, close, forward]);

  if (!step || !box) return null;

  const pad = 8;
  const vw = typeof window === "undefined" ? 1440 : innerWidth;
  const vh = typeof window === "undefined" ? 900 : innerHeight;
  // the pointer rests just inside the target's lower-left, like a hand about to click it
  const px = box.x + Math.min(box.w / 2, 36);
  const py = box.y + Math.min(box.h / 2, 28);
  const cardW = Math.min(360, vw - 32);
  // below the target, else above it, else (a target taller than the room) pinned to the screen's foot
  const CARD_H = 220;
  const NAV_H = 80;
  const fitsBelow = box.y + box.h + pad + 14 + CARD_H < vh;
  const fitsAbove = box.y - pad - 14 - CARD_H > NAV_H;
  const anchorBottom = !fitsBelow;
  const cardX = fitsBelow || fitsAbove ? Math.min(Math.max(16, box.x), vw - cardW - 16) : vw - cardW - 24;
  const cardY = fitsBelow ? box.y + box.h + pad + 14 : fitsAbove ? box.y - pad - 14 : vh - 24;

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label="Guided tour">
      {/* the page stays visible but still while the tour talks */}
      <div className="fixed inset-0 z-[60]" onClick={close} aria-hidden />
      <div
        className="tour-spot pointer-events-none fixed left-0 top-0 z-[61] rounded-[10px]"
        style={{ transform: `translate(${box.x - pad}px, ${box.y - pad}px)`, width: box.w + pad * 2, height: box.h + pad * 2 }}
        aria-hidden
      />
      <div className="tour-pointer pointer-events-none fixed left-0 top-0 z-[63]" style={{ transform: `translate(${px}px, ${py}px)` }} aria-hidden>
        <span key={arrived} className="tour-ripple" />
        <svg width="26" height="30" viewBox="0 0 26 30" className="relative">
          <path d="M2 2 L2 24 L8 18.5 L12.5 28 L16.5 26.2 L12 17 L20 17 Z" fill="var(--color-ink)" stroke="var(--color-paper)" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </div>
      <div
        className="tour-card fixed z-[62] flex flex-col gap-3 rounded-[var(--radius-card,12px)] border border-rule-2 bg-paper-2 p-5 text-ink"
        style={{ width: cardW, transform: `translate(${cardX}px, ${cardY}px)${anchorBottom ? " translateY(-100%)" : ""}`, left: 0, top: 0 }}
        aria-live="polite"
      >
        <div key={i} className="tour-copy flex flex-col gap-1.5">
          <p className="text-lg font-medium">{step.title}</p>
          <p className="text-sm leading-relaxed text-ink-2">{step.body}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-1">
          <span className="flex gap-1.5" aria-label={`Step ${i + 1} of ${steps.length}`}>
            {steps.map((_, n) => (
              <span key={n} className={`tour-dot ${n === i ? "is-on" : n < i ? "is-done" : ""}`} />
            ))}
          </span>
          <span className="ml-auto flex items-center gap-1">
            <button className="inline-flex min-h-11 items-center px-3 text-sm text-muted hover:text-ink" onClick={close}>Skip</button>
            {i > 0 && <button className="btn btn-ghost h-11" onClick={() => setI(i - 1)}>Back</button>}
            <button ref={next} className="btn btn-primary h-11" onClick={forward}>
              {last ? (tour.next ? tour.next.label : "Done") : "Next"}
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}
