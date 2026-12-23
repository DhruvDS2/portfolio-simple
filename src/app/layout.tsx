import type { Metadata } from "next";
import { site } from "@content/site";
import { ScrollProvider } from "@/lib/scroll";
import { TransitionProvider } from "@/lib/transition";
import { Cursor } from "@/components/cursor/Cursor";
import { Nav } from "@/components/nav/Nav";
import { Header } from "@/components/shell/Header";
import { PageTransition } from "@/components/shell/PageTransition";
import { Preloader } from "@/components/shell/Preloader";
import { ReturnHome } from "@/components/shell/ReturnHome";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.siteUrl),
  title: { default: site.name, template: `%s · ${site.name}` },
  description: `${site.name}. ${site.intro.tagline}`,
  openGraph: { title: site.name, description: site.intro.tagline, type: "website", url: "/" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/", types: { "text/plain": "/llms.txt" } },
  icons: {
    icon: [
      { url: "/icon.png?v=3", type: "image/png", sizes: "512x512" },
      { url: "/favicon.ico?v=3", sizes: "32x32" },
    ],
    apple: "/apple-icon.png?v=3",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={fontVariables}>
      <body className="bg-bg text-text">
        <a
          href="#main"
          data-scheme="dark"
          className="sr-only font-sans text-text focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-(--z-preloader) focus:bg-bg focus:px-4 focus:py-2"
        >
          {site.ui.skipToContent}
        </a>
        <TransitionProvider>
          <ScrollProvider>
            <Nav />
            <PageTransition />
            <ReturnHome />
            <div id="smooth-wrapper">
              <div id="smooth-content">
                <Header />
                <main id="main" className="relative z-(--z-content)">
                  {children}
                </main>
              </div>
            </div>
            <Preloader />
          </ScrollProvider>
        </TransitionProvider>
        <Cursor />
      </body>
    </html>
  );
}
