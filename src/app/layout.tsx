import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { wire } from "@/wiring";
import "./globals.css";

const DESCRIPTION = "What it costs to replace a cesspool in Hawaii, which loans are open, and when to start. Make a free plan for your house, with dates for your calendar.";

export function generateMetadata(): Metadata {
  const { appName, siteUrl } = wire();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: `Cesspool conversion in Hawaii: cost, loans and deadlines · ${appName}`, template: `%s · ${appName}` },
    description: DESCRIPTION,
    icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" },
    openGraph: { type: "website", siteName: appName, images: [{ url: "/share.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#fdf9f1" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/figtree.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/bricolage.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body className="flex min-h-dvh flex-col font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:m-3 focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-white">Skip to the content</a>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
