"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { resetDemo } from "@/lib/backend";
import { config } from "@/lib/config";
import { shortAddr } from "@/lib/format";
import { DEMO_WALLETS, useOpenTask } from "@/lib/store";
import { setMode } from "@/lib/mode";
import { ModeSwitch } from "./ModeSwitch";
import { Search, SearchIcon, openSearch } from "./Search";
import { TOURED, startTour } from "./Tour";
import { Mark } from "./ui";

const LINKS = [
  { href: "/discover", label: "Discover" },
  { href: "/projects", label: "Projects" },
  { href: "/talent", label: "Talent" },
  { href: "/dashboard", label: "Dashboard" },
];

// First visit: offer the pointer tour until it is taken or dismissed.
const welcomeListeners = new Set<() => void>();
function setToured() {
  localStorage.setItem(TOURED, "1");
  welcomeListeners.forEach((l) => l());
}
function WelcomeBanner() {
  const toured = useSyncExternalStore(
    (l) => (welcomeListeners.add(l), () => welcomeListeners.delete(l)),
    () => localStorage.getItem(TOURED) === "1",
    () => true,
  );
  if (toured) return null;
  return (
    <div className="nav-note on-amber">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-3 text-sm">
        <span className="py-2">New to OpenTask? A one-minute tour points at each part of the page and says what it does.</span>
        <span className="flex items-center gap-2">
          <button className="link inline-flex min-h-11 items-center font-medium" onClick={() => { setToured(); startTour(); }}>Take the tour</button>
          <button className="inline-flex min-h-11 min-w-11 items-center justify-center" aria-label="Dismiss the tour prompt" onClick={setToured}>✕</button>
        </span>
      </div>
    </div>
  );
}

// The live network is someone else's computer: when it doesn't answer, say so and offer the demo.
function OfflineBanner() {
  const { error, demo, reload } = useOpenTask();
  if (!error || demo) return null;
  return (
    <div role="alert" className="nav-note on-amber">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 text-sm">
        <span className="py-2 font-medium">{config.chainName} isn&rsquo;t answering, so live data can&rsquo;t load.</span>
        <span className="flex items-center gap-5">
          <button className="link inline-flex min-h-11 items-center font-medium" onClick={() => reload()}>Try again</button>
          <button className="link inline-flex min-h-11 items-center font-medium" onClick={() => setMode("demo")}>Use the demo</button>
        </span>
      </div>
    </div>
  );
}

// After a wallet connects, ask for a profile until there is one.
function ProfilePrompt({ path }: { path: string }) {
  const { account, data } = useOpenTask();
  if (!account || !data || data.profiles[account]?.handle || path.startsWith("/dashboard")) return null;
  return (
    <div className="nav-note on-amber">
      <div className="wrap flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
        <span>Add a handle and your skills so projects can find you.</span>
        <Link href="/dashboard" className="link font-medium">Set up your profile</Link>
      </div>
    </div>
  );
}

/** What the header counts: open work for everyone, and what is waiting on you. */
function useCounts(): Record<string, number> {
  const { data, account } = useOpenTask();
  if (!data) return {};
  const mine = new Set(account ? data.projects.filter((p) => p.admins.includes(account)).map((p) => p.id) : []);
  const waiting = data.tasks.filter(
    (t) =>
      (account && t.contributor === account && t.status === "revision") ||
      (mine.has(t.projectId) && ((t.status === "submitted" && t.contributor !== account) || (t.mode === "apply" && t.status === "open" && t.applicants > 0))),
  ).length;
  return { "/discover": data.tasks.filter((t) => t.status === "open").length, "/dashboard": waiting };
}

const countLabel = (href: string, n: number) => (href === "/dashboard" ? `${n} waiting` : `${n} open`);

function TabLabel({ href, label, n }: { href: string; label: string; n?: number }) {
  return (
    <>
      {label}
      {!!n && <span key={n} className={href === "/dashboard" ? "nav-due" : "nav-count measured"}>{n}<span className="sr-only"> {countLabel(href, n).replace(/^\d+ /, "")}</span></span>}
    </>
  );
}

/**
 * The page you are on stands up into the header as an amber tab, and slides when you move.
 * The amber row is a copy of the links clipped to the tab, so a word changes colour as the tab crosses it.
 */
function NavTabs({ path }: { path: string }) {
  const counts = useCounts();
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const place = () => {
      const on = el.querySelector<HTMLElement>('a[aria-current="page"]');
      el.dataset.up = on ? "1" : "0";
      if (!on || !on.offsetWidth) return;
      el.style.setProperty("--x1", `${on.offsetLeft}px`);
      el.style.setProperty("--x2", `${on.offsetLeft + on.offsetWidth}px`);
    };
    place();
    const ready = requestAnimationFrame(() => requestAnimationFrame(() => { el.dataset.ready = "1"; }));
    const ro = new ResizeObserver(place);
    el.querySelectorAll("a").forEach((a) => ro.observe(a));
    return () => {
      cancelAnimationFrame(ready);
      ro.disconnect();
    };
  }, [path]);
  return (
    <nav ref={row} className="nav-tabs max-lg:hidden" aria-label="Main">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="nav-tab" aria-current={path.startsWith(l.href) ? "page" : undefined}>
          <TabLabel {...l} n={counts[l.href]} />
        </Link>
      ))}
      <span className="nav-lit" aria-hidden>
        {LINKS.map((l) => <span key={l.href} className="nav-tab"><TabLabel {...l} n={counts[l.href]} /></span>)}
      </span>
      <span className="nav-flare is-left" aria-hidden />
      <span className="nav-flare is-right" aria-hidden />
    </nav>
  );
}

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} className="brand flex min-h-11 items-center gap-2.5 font-medium" aria-label="OpenTask home">
      <Mark className="size-8" />
      <span className="text-[1.375rem] tracking-[-0.035em]">OpenTask</span>
    </Link>
  );
}

/** Phones and tablets: the menu is a whole amber page that opens out of its own button. */
function MobileMenu({ path }: { path: string }) {
  const { account, demo, name, connect, connecting, disconnect } = useOpenTask();
  const counts = useCounts();
  const box = useRef<HTMLDialogElement>(null);
  const close = () => box.current?.close();
  // A phone turned sideways or a window made wide gets the full header instead.
  useEffect(() => {
    const wide = matchMedia("(min-width: 64rem)");
    const shut = () => wide.matches && box.current?.close();
    wide.addEventListener("change", shut);
    return () => wide.removeEventListener("change", shut);
  }, []);
  return (
    <>
      <button className="nav-burger lg:hidden" aria-haspopup="dialog" aria-label="Menu" onClick={() => box.current?.showModal()}>
        <span /><span />
        {!!counts["/dashboard"] && <i className="nav-due" aria-hidden>{counts["/dashboard"]}</i>}
      </button>
      <dialog ref={box} className="menu on-amber" aria-label="Menu">
        <div className="wrap flex h-[72px] shrink-0 items-center justify-between">
          <Brand onClick={close} />
          <button className="nav-burger is-open" aria-label="Close menu" onClick={close}><span /><span /></button>
        </div>
        <nav aria-label="Main" className="wrap menu-links">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={close} aria-current={path.startsWith(l.href) ? "page" : undefined} className="menu-link">
              <span>{l.label}</span>
              {!!counts[l.href] && <small>{countLabel(l.href, counts[l.href])}</small>}
            </Link>
          ))}
        </nav>
        <div className="menu-dock">
          <ModeSwitch className="w-full" />
          {account ? (
            <div className="flex items-center justify-between gap-4">
              <Link href={`/u/${account}`} onClick={close} className="min-w-0 truncate text-xl font-medium tracking-[-0.02em]">{name(account)}</Link>
              <button className="link min-h-11 shrink-0 text-sm text-ink-2" onClick={disconnect}>Disconnect</button>
            </div>
          ) : demo ? (
            <Link href="/dashboard" onClick={close} className="btn btn-primary h-12 text-base">Try a demo wallet</Link>
          ) : (
            // Adena opens its own window, which a modal menu would cover.
            <button className="btn btn-primary h-12 text-base" disabled={connecting} onClick={() => { close(); connect(); }}>Connect Adena</button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button className="btn btn-ghost h-12" onClick={() => { close(); openSearch(); }}><SearchIcon /> Search</button>
            <button className="btn btn-ghost h-12" onClick={() => { close(); startTour(); }}>Guide</button>
          </div>
        </div>
      </dialog>
    </>
  );
}

export function Nav() {
  const path = usePathname();
  // The header grows when a prompt shows under it; the page's top padding follows its height.
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--nav-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <header ref={header} className="nav fixed inset-x-0 top-0 z-40">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 btn btn-primary">
        Skip to content
      </a>
      <div className="nav-bar">
        <div className="wrap flex h-[72px] items-center gap-3 lg:gap-8">
          <Brand />
          <NavTabs path={path} />
          <div className="ml-auto flex items-center gap-2.5">
            <button className="nav-search" aria-label="Search" aria-keyshortcuts="/ Meta+K Control+K" onClick={openSearch}>
              <SearchIcon /> <span className="max-xl:hidden">Search</span> <kbd className="measured max-xl:hidden">/</kbd>
            </button>
            <button className="min-h-11 px-2 text-sm text-ink-2 transition-colors hover:text-ink max-xl:hidden" onClick={startTour}>Guide</button>
            <ModeSwitch className="max-xl:hidden" />
            <div className="max-lg:hidden"><WalletButton /></div>
            <MobileMenu path={path} />
          </div>
        </div>
      </div>
      <OfflineBanner />
      <WelcomeBanner />
      <ProfilePrompt path={path} />
      <Search />
    </header>
  );
}

export function WalletButton({ full = false }: { full?: boolean }) {
  const { account, connect, disconnect, connecting, data, demo } = useOpenTask();
  const handle = account ? data?.profiles[account]?.handle : undefined;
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

  if (!demo && !account) {
    return (
      <button className={`btn btn-primary ${w}`} onClick={() => connect()} disabled={connecting}>
        {connecting ? "Connecting…" : "Connect Adena"}
      </button>
    );
  }

  return (
    <div ref={ref} data-tour="wallet" className={`relative ${w}`}>
      <button className={`btn ${account ? "btn-ghost" : "btn-primary"} ${w}`} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
        {account ? (
          <>
            <span className={handle ? "" : "font-mono"}>{handle ? `@${handle}` : shortAddr(account)}</span>
          </>
        ) : (
          "Try a demo wallet"
        )}
      </button>
      {menu && (
        <div role="menu" className={`menu-in card absolute right-0 z-50 mt-2 w-80 p-1.5 ${full ? "left-0 w-auto" : ""}`}>
          {account && (
            <Link role="menuitem" href={`/u/${account}`} className="block rounded-md px-3 py-2.5 text-sm hover:bg-raised" onClick={() => setMenu(false)}>
              My profile
            </Link>
          )}
          {!demo && (
            <a role="menuitem" href={config.faucet} target="_blank" rel="noopener" className="block rounded-md px-3 py-2.5 text-sm hover:bg-raised" onClick={() => setMenu(false)}>
              Get free test GNOT
            </a>
          )}
          {demo && (
            <>
              <p className="px-3 pb-1 pt-2 text-xs text-muted">Act as a demo account</p>
              {DEMO_WALLETS.map((d) => (
                <button
                  key={d.address}
                  role="menuitem"
                  className={`flex w-full flex-col rounded-md px-3 py-2 text-left text-sm hover:bg-raised ${account === d.address ? "text-accent" : ""}`}
                  onClick={() => {
                    connect(d.address);
                    setMenu(false);
                  }}
                >
                  <span>{d.label}</span>
                  <span className="text-xs text-muted">{d.hint}</span>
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
