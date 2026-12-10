"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { resetDemo } from "@/lib/backend";
import { config } from "@/lib/config";
import { shortAddr } from "@/lib/format";
import { DEMO_WALLETS, useOpenTask } from "@/lib/store";
import { Mark } from "./ui";

const LINKS = [
  { href: "/tasks", label: "Tasks" },
  { href: "/projects", label: "Projects" },
  { href: "/dashboard", label: "Dashboard" },
];

export function Nav() {
  const path = usePathname();
  // The menu belongs to the page it was opened on, so navigating closes it.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 btn btn-primary">
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <Link href="/" className="flex items-center gap-2.5 font-medium tracking-tight" aria-label="OpenTask home">
          <Mark />
          <span className="text-lg">OpenTask</span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-md px-3 py-2 text-sm transition-colors hover:text-ink ${path.startsWith(l.href) ? "text-ink" : "text-muted"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden md:block">
          <WalletButton />
        </div>
        <button
          className="btn btn-ghost ml-auto md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpenAt(open ? null : path)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-16 bottom-0 z-40 flex flex-col gap-2 bg-bg px-5 py-6 md:hidden">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="border-b border-line py-4 text-xl">
              {l.label}
            </Link>
          ))}
          <div className="mt-6">
            <WalletButton full />
          </div>
        </div>
      )}
    </header>
  );
}

export function WalletButton({ full = false }: { full?: boolean }) {
  const { account, connect, disconnect, connecting } = useOpenTask();
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const w = full ? "w-full" : "";
  const demo = config.source === "mock";

  if (!demo && !account) {
    return (
      <button className={`btn btn-primary ${w}`} onClick={() => connect()} disabled={connecting}>
        {connecting ? "Connecting…" : "Connect Adena"}
      </button>
    );
  }

  return (
    <div ref={ref} className={`relative ${w}`}>
      <button className={`btn ${account ? "btn-ghost" : "btn-primary"} ${w}`} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
        {account ? (
          <>
            <span className="size-2 rounded-full bg-st-accepted" aria-hidden />
            <span className="font-mono">{shortAddr(account)}</span>
          </>
        ) : (
          "Try a demo wallet"
        )}
      </button>
      {menu && (
        <div role="menu" className={`card absolute right-0 z-50 mt-2 w-72 p-1.5 shadow-2xl shadow-black/50 ${full ? "left-0 w-auto" : ""}`}>
          {account && (
            <Link role="menuitem" href={`/u/${account}`} className="block rounded-md px-3 py-2.5 text-sm hover:bg-raised" onClick={() => setMenu(false)}>
              My profile
            </Link>
          )}
          {demo && (
            <>
              <p className="px-3 pb-1 pt-2 text-xs text-muted">Act as a demo account</p>
              {DEMO_WALLETS.map((d) => (
                <button
                  key={d.address}
                  role="menuitem"
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm hover:bg-raised ${account === d.address ? "text-accent" : ""}`}
                  onClick={() => {
                    connect(d.address);
                    setMenu(false);
                  }}
                >
                  {d.label}
                  <span className="font-mono text-xs text-muted">{shortAddr(d.address)}</span>
                </button>
              ))}
            </>
          )}
          {account && (
            <button role="menuitem" className="block w-full rounded-md px-3 py-2.5 text-left text-sm text-muted hover:bg-raised" onClick={() => { disconnect(); setMenu(false); }}>
              Disconnect
            </button>
          )}
          {demo && (
            <button
              role="menuitem"
              className="block w-full rounded-md border-t border-line px-3 py-2.5 text-left text-sm text-muted hover:bg-raised"
              onClick={() => {
                resetDemo();
                window.location.reload();
              }}
            >
              Reset demo data
            </button>
          )}
        </div>
      )}
    </div>
  );
}
