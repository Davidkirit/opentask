import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Host_Grotesk } from "next/font/google";
import { Suspense } from "react";
import { Nav } from "@/components/Nav";
import { SiteFooter } from "@/components/SiteFooter";
import { Tour } from "@/components/Tour";
import { TxToast } from "@/components/TxToast";
import { config } from "@/lib/config";
import { OpenTaskProvider } from "@/lib/store";
import "./globals.css";

// Console's two faces: Host Grotesk for what a person reads, Atkinson Hyperlegible Mono for what the chain wrote.
const host = Host_Grotesk({ variable: "--font-host-grotesk", subsets: ["latin"], weight: ["400", "500"] });
const atkinson = Atkinson_Hyperlegible_Mono({ variable: "--font-atkinson-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "OpenTask: real work from open projects, verified on Gno.land", template: "%s · OpenTask" },
  description:
    "Contributors find real work from open projects, and every approved contribution becomes a verified record on Gno.land.",
  openGraph: {
    title: "OpenTask",
    description: "Do the work. Prove your worth. Approved contributions become verified records on Gno.land.",
    type: "website",
  },
  other: {
    "gnoconnect:rpc": config.rpc,
    "gnoconnect:chainid": config.chainId,
    "gnoconnect:txdomains": "auto",
  },
};

export const viewport: Viewport = { themeColor: "#1a1d22" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-type="software" suppressHydrationWarning className={`${host.variable} ${atkinson.variable} h-full antialiased`}>
      <head>
        <meta name="page-type" content="software" />
        <meta name="site-kind" content="software" />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <OpenTaskProvider>
          <Suspense fallback={<header className="nav fixed inset-x-0 top-0 z-40"><div className="nav-bar h-[75px]" /></header>}>
            <Nav />
          </Suspense>
          <main id="main" className="flex-1 pt-[var(--nav-h,4rem)]">
            {children}
          </main>
          <Suspense fallback={null}>
            <SiteFooter />
          </Suspense>
          <Suspense fallback={null}>
            <Tour />
          </Suspense>
          <TxToast />
        </OpenTaskProvider>
      </body>
    </html>
  );
}
