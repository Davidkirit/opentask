"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RecordCard } from "@/components/Profile";
import { Skeleton } from "@/components/ui";
import { config } from "@/lib/config";
import { useOpenTask } from "@/lib/store";

// The footer. On the landing page it is also the closing screen: the call to act
// beside the record a first contribution becomes.
export function SiteFooter() {
  const landing = usePathname() === "/";
  return (
    <footer className={`closing border-t border-line ${landing ? "flex min-h-svh flex-col" : ""}`}>
      <div className={`wrap flex flex-col ${landing ? "flex-1 pb-[72px] pt-16" : "py-10"}`}>
      {landing && <Close />}
      <div className={`flex flex-col gap-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between ${landing ? "border-t border-line pt-8" : ""}`}>
        <p className="text-ink">
          OpenTask <span className="text-muted">· Do the work. Prove your worth.</span>
          {config.source === "mock" && <span className="block text-xs text-muted">Showing demo data. Connect a Gno.land node for live records.</span>}
        </p>
        <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Footer">
          {[
            ["/discover", "Discover"],
            ["/projects", "Projects"],
            ["/talent", "Talent"],
          ].map(([h, l]) => (
            <Link key={h} className="link inline-flex min-h-11 min-w-11 items-center justify-center" href={h}>{l}</Link>
          ))}
          <a className="link inline-flex min-h-11 min-w-11 items-center justify-center" href="https://github.com/Davidkirit/opentask" target="_blank" rel="noopener">GitHub</a>
          <a className="link inline-flex min-h-11 min-w-11 items-center justify-center" href="https://x.com/templeofzephan" target="_blank" rel="noopener">X</a>
        </nav>
      </div>
      </div>
    </footer>
  );
}

function Close() {
  const { data } = useOpenTask();
  const last = data?.contributions.at(-1);
  return (
    <div className="grid flex-1 content-center items-start gap-x-6 gap-y-12 pb-12 lg:grid-cols-12">
      <div className="flex flex-col items-start gap-8 lg:col-span-6">
        <h2 className="max-w-xl text-4xl font-medium tracking-[-0.03em] sm:text-5xl">Your next OpenTask contribution could be your proof.</h2>
        <p className="max-w-md text-lg text-muted">Pick an opportunity and do the work. Once a project approves it, you get a record like this one.</p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/discover" className="btn btn-primary h-12 px-6 text-base">Find an opportunity</Link>
          <Link href="/talent" className="btn btn-ghost h-12 px-6 text-base">Browse contributors</Link>
        </div>
      </div>
      <div data-ui className="min-w-0 lg:col-span-6 lg:col-start-7">
        {data && last ? <RecordCard c={last} project={data.projects[last.projectId]} showContributor /> : <Skeleton className="h-72" />}
      </div>
    </div>
  );
}
