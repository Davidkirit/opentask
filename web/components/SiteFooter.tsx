"use client";

import Link from "next/link";
import { config } from "@/lib/config";
import { useOpenTask } from "@/lib/store";
import { ModeSwitch } from "./ModeSwitch";
import { startTour } from "./Tour";
import { Mark } from "./ui";

// The footer: a mast, the wordmark set large over the site's real links.
export function SiteFooter() {
  const { demo } = useOpenTask();
  return (
    <footer className="closing border-t border-rule bg-paper-3">
      <div className="wrap flex flex-col gap-10 py-16">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <p className="flex items-center gap-4 text-[length:var(--text-display-s)] font-medium leading-none tracking-[var(--tracking-display)] text-ink">
            <Mark className="size-12 shrink-0" />
            OpenTask
          </p>
          <nav className="flex flex-wrap gap-x-2 gap-y-1" aria-label="Footer">
            {[
              ["/discover", "Discover"],
              ["/projects", "Projects"],
              ["/talent", "Talent"],
            ].map(([h, l]) => (
              <Link key={h} className="link inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-ink-2" href={h}>{l}</Link>
            ))}
            <button className="link inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-ink-2" onClick={startTour}>Guide</button>
            <a className="link inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-ink-2" href="https://github.com/Davidkirit/opentask" target="_blank" rel="noopener">GitHub</a>
            <a className="link inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-ink-2" href="https://x.com/templeofzephan" target="_blank" rel="noopener">X</a>
          </nav>
        </div>
        <div className="flex flex-col gap-2 border-t border-rule pt-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>Do the work. Prove your worth. Unlock opportunities.</p>
          <div className="flex items-center gap-4"><p>{demo ? "Showing demo data." : `Live on ${config.chainName}.`}</p><ModeSwitch /></div>
        </div>
      </div>
    </footer>
  );
}
