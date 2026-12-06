import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "furnuture – inkoopplanner voor je nieuwe huis",
  description: "Plak je Funda-link en plan per kamer wat je gaat kopen: prijzen, budget en een overzicht per winkel.",
  appleWebApp: { capable: true, title: "furnuture", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ecede9" },
    { media: "(prefers-color-scheme: dark)", color: "#14171a" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Plausible: cookie-free (no cookiebanner needed), only loaded when a domain is configured.
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  return (
    <html lang="nl">
      <head>
        {/* Archivo, one family: wide and heavy for headings and numbers, normal width for text (design-system/furnuture/MASTER.md) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&display=swap"
        />
        {plausibleDomain && <script defer data-domain={plausibleDomain} src="https://plausible.io/js/script.js" />}
      </head>
      <body>{children}</body>
    </html>
  );
}
