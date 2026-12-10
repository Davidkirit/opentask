import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { Nav } from "@/components/Nav";
import { TxToast } from "@/components/TxToast";
import { Mark } from "@/components/ui";
import { config } from "@/lib/config";
import { OpenTaskProvider } from "@/lib/store";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "OpenTask: open-source work, verified on Gno.land", template: "%s · OpenTask" },
  description:
    "Projects post tasks, contributors ship the work, and every accepted contribution becomes a portable reputation recorded on Gno.land.",
  openGraph: {
    title: "OpenTask",
    description: "Open-source tasks with a contributor reputation anyone can verify on Gno.land.",
    type: "website",
  },
  other: {
    "gnoconnect:rpc": config.rpc,
    "gnoconnect:chainid": config.chainId,
    "gnoconnect:txdomains": "auto",
  },
};

export const viewport: Viewport = { themeColor: "#0a0d14" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <OpenTaskProvider>
          <Suspense fallback={<div className="sticky top-0 z-40 h-16 border-b border-line bg-bg" />}>
            <Nav />
          </Suspense>
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
          <TxToast />
        </OpenTaskProvider>
      </body>
    </html>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 text-ink">
          <Mark className="size-6" />
          <span>OpenTask</span>
          <span className="text-muted">· built on Gno.land</span>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
          <Link className="link" href="/tasks">Tasks</Link>
          <Link className="link" href="/projects">Projects</Link>
          <a className="link" href="https://github.com/Davidkirit/opentask" target="_blank" rel="noopener">GitHub</a>
          <a className="link" href="https://x.com/templeofzephan" target="_blank" rel="noopener">X</a>
        </nav>
      </div>
    </footer>
  );
}
