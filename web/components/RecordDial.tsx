"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";

// The OpenTask mark's open ring, drawn as a dial you can turn. The arc from OPEN_AT round to the
// top is the work; the last stretch, the gap in the mark, only closes when the record is written.

const OPEN_AT = 105; // degrees clockwise from 12 o'clock, where the mark's ring begins
export const WORK = 255 / 360; // share of the sweep that is work; the rest is the chain's
const TICKS = 240;
const INTRO_MS = 3600;

export type Stop = { key: string; at: number };

/** Places event times along the work arc; events too close to tell apart are spread evenly. */
export function placeStops(times: number[]): number[] {
  const first = times[0] ?? 0;
  const span = (times.at(-1) ?? 0) - first;
  const tight = span <= 0 || times.some((t, i) => i > 0 && (t - times[i - 1]) / span < 0.05);
  return times.map((t, i) => {
    const f = tight ? i / Math.max(1, times.length - 1) : (t - first) / span;
    return 0.02 + f * (WORK - 0.02);
  });
}

const stopAt = (stops: Stop[], s: number) => {
  let n = 0;
  stops.forEach((x, i) => { if (x.at <= s + 0.004) n = i; });
  return n;
};

type Engine = { go(index: number): void };

export function RecordDial({ stops, value, onChange, onTouch, children }: {
  stops: Stop[];
  value: number;
  onChange: (index: number) => void;
  onTouch: () => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const report = useRef({ onChange, onTouch });
  useEffect(() => { report.current = { onChange, onTouch }; }, [onChange, onTouch]);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    const g = cv?.getContext("2d");
    if (!el || !cv || !g) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const css = getComputedStyle(cv);
    const ink = css.getPropertyValue("--dial-ink").trim();
    const chain = css.getPropertyValue("--dial-chain").trim();
    const marks = new Set(stops.map((s) => Math.round(s.at * TICKS) % TICKS));
    const ready = stops.length > 0;

    let size = 0, raf = 0, started = 0;
    let s = calm && ready ? 1 : 0;
    let target = ready ? 1 : 0;
    let intro = ready && !calm;
    let index = calm && ready ? stops.length - 1 : 0;
    let near = 0, nearTarget = 0, hand = 0;

    const draw = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, size, size);
      g.translate(size / 2, size / 2);
      const base = size * 0.04;
      const R = size / 2 - base * 1.1;
      for (let i = 0; i < TICKS; i++) {
        const at = i / TICKS;
        const deg = OPEN_AT + at * 360;
        const lit = ready && at <= s;
        const mark = marks.has(i) && at > 0;
        // ticks lean out toward the hand, the closest the most
        let d = Math.abs(((deg - hand) % 360 + 540) % 360 - 180);
        d = near * Math.exp(-((d / 13) ** 2));
        const len = base * (mark ? 1.9 : lit ? 1.15 : 0.7) + d * base * 1.1;
        const a = ((deg - 90) * Math.PI) / 180;
        const r1 = R + d * base * 0.7;
        g.beginPath();
        g.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        g.lineTo(Math.cos(a) * (r1 - len), Math.sin(a) * (r1 - len));
        g.lineWidth = (mark ? 5 : lit ? 3.2 : 1.6) * (size / 760) + 0.4;
        g.strokeStyle = at > WORK ? chain : ink;
        g.globalAlpha = lit ? 1 : at > WORK ? 0.4 : 0.32;
        g.stroke();
      }
      g.globalAlpha = 1;
    };

    const frame = (t: number) => {
      raf = 0;
      if (intro) {
        started ||= t;
        const k = Math.min(1, (t - started) / INTRO_MS);
        s = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        const n = stopAt(stops, s);
        if (n !== index) report.current.onChange((index = n));
        if (k === 1) intro = false;
      } else s = calm ? target : s + (target - s) * 0.15;
      near += (nearTarget - near) * (calm ? 1 : 0.16);
      const still = !intro && Math.abs(target - s) < 0.0005 && Math.abs(nearTarget - near) < 0.004;
      if (still) { s = target; near = nearTarget; }
      draw();
      if (!still) wake();
    };
    const wake = () => { raf ||= requestAnimationFrame(frame); };

    const settle = (n: number) => {
      if (n !== index) report.current.onChange((index = n));
    };
    engine.current = {
      go(n) {
        intro = false;
        index = n;
        target = stops[n]?.at ?? 0;
        wake();
      },
    };

    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      const dist = Math.hypot(x, y) / (r.width / 2);
      if (!ready || dist < 0.74 || dist > 1.06) return leave();
      el.style.cursor = "grab";
      intro = false;
      hand = (Math.atan2(y, x) * 180) / Math.PI + 90;
      nearTarget = 1;
      target = (((hand - OPEN_AT) % 360) + 360) % 360 / 360;
      report.current.onTouch();
      settle(stopAt(stops, target));
      wake();
    };
    // let go: the dial clicks to the stop it is showing
    const leave = () => {
      if (!nearTarget) return;
      el.style.cursor = "";
      nearTarget = 0;
      target = stops[index]?.at ?? 0;
      wake();
    };

    const ro = new ResizeObserver(() => {
      size = cv.clientWidth;
      const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = cv.height = Math.round(size * dpr);
      draw();
    });
    ro.observe(cv);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", move);
    el.addEventListener("pointerleave", leave);
    if (calm && ready) report.current.onChange(index);
    wake();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", leave);
      engine.current = null;
    };
  }, [stops]);

  const pick = useCallback((n: number) => {
    report.current.onTouch();
    report.current.onChange(n);
    engine.current?.go(n);
  }, []);

  return (
    <div ref={box} className="dial" data-tour="record">
      <canvas ref={canvas} className="dial-ring" aria-hidden />
      <div className="dial-face">
        {children}
        <div className="dial-stops" role="group" aria-label="Steps of this record">
          {stops.map((s, i) => (
            <button key={s.key} className="dial-stop" aria-label={s.key} aria-pressed={i === value} data-past={i < value || undefined} data-chain={i === stops.length - 1 || undefined} onClick={() => pick(i)}>
              <span />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
