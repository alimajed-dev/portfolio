import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { GoogleAnalytics } from "@next/third-parties/google";
import { SectionTabs } from "@/components/SectionTabs";
import { SiteHeader } from "@/components/SiteHeader";
import { rootMetadata } from "@/lib/seo";
import "./globals.css";

/** Unset in dev and in any environment that hasn't been given an ID — GA is then simply not loaded. */
const gaId = process.env.NEXT_PUBLIC_GA_ID;

/**
 * Self-hosted rather than `next/font/google`: that variant fetches the font from
 * Google at build time, so a restricted CI runner or a Google Fonts outage fails
 * the build before app code is even compiled.
 */
const archivo = localFont({
  src: "./fonts/archivo-latin-variable.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  style: "normal",
  display: "swap",
});

export const metadata: Metadata = rootMetadata;

export const viewport: Viewport = {
  themeColor: "#0b1324",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="antialiased">
        <div className="mx-auto w-full max-w-[648px] px-6 pb-24 pt-16 text-[16px]/[1.7] text-ink-soft sm:pt-28">
          <SiteHeader />
          <SectionTabs />
          <main className="mt-12">{children}</main>
        </div>
      </body>
      {gaId ? <GoogleAnalytics gaId={gaId} /> : null}
    </html>
  );
}
