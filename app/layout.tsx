import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter, Literata } from "next/font/google";
import { cookies } from "next/headers";

import { BethelSplash } from "@/components/bethel/splash";
import { ServiceWorkerRegister } from "@/components/bethel/service-worker-register";
import { THEME_COOKIE, ThemeScript, parseThemeChoice } from "@/components/bethel/theme-script";
import { siteUrl } from "@/lib/env";

import "./globals.css";
import "./shell.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const literata = Literata({
  subsets: ["latin"],
  variable: "--font-literata",
  display: "swap",
});

const garamond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-garamond",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BETHEL — Christ Mission at Bethel International Ministry",
    template: "%s · BETHEL",
  },
  description:
    "Daily devotional, Bible, prayer and teaching from Christ Mission at Bethel International Ministry. Our God Answers Prayers.",
  applicationName: "BETHEL",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "BETHEL",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F7FB" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1220" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const theme = parseThemeChoice(cookieStore.get(THEME_COOKIE)?.value);

  return (
    <html lang="en" data-theme={theme} suppressHydrationWarning>
      <head>
        <ThemeScript />
        {/* The splash logo is the first thing painted; preload keeps the cold
            start under the 1.8s budget on a slow connection. */}
        <link rel="preload" as="image" href="/brand/splash-logo.png" />
      </head>
      <body className={`${inter.variable} ${literata.variable} ${garamond.variable}`}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-[var(--radius-sm)] focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Skip to content
        </a>
        {children}
        <BethelSplash />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
