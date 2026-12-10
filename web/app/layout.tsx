import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { Nav } from "@/components/Nav";
import { SiteFooter } from "@/components/SiteFooter";
import { TxToast } from "@/components/TxToast";
import { config } from "@/lib/config";
import { OpenTaskProvider } from "@/lib/store";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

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

export const viewport: Viewport = { themeColor: "#0a0d14" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-type="software" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <meta name="page-type" content="software" />
        <meta name="site-kind" content="software" />
        {/* the kit's hero entrance and moment hooks (design-taste-frontend motion.md, moments.md) */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700);" +
              "document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500);" +
              // React renders the figures after the data loads, so the page mounts its moment itself
              "window.__momentsManual=true;",
          }}
        />
        <link rel="modulepreload" href="/assets/moments/moments.js" />
        <link rel="modulepreload" href="/assets/moments/lib.js" />
        <link rel="modulepreload" href="/assets/moments/counter-rolls/moment.js" />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <OpenTaskProvider>
          <Suspense fallback={<header className="nav fixed inset-x-0 top-0 z-40 h-16 border-b border-line bg-bg" />}>
            <Nav />
          </Suspense>
          <main id="main" className="flex-1 pt-16">
            {children}
          </main>
          <Suspense fallback={null}>
            <SiteFooter />
          </Suspense>
          <TxToast />
        </OpenTaskProvider>
      </body>
    </html>
  );
}
