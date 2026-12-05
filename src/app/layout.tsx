import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";

import { ClarityAnalytics } from "@/components/clarity-analytics";
import { ConsentBanner } from "@/components/cookie-consent";
import { DatabuddyAnalytics } from "@/components/databuddy-analytics";
import {
  GoogleAnalytics,
  GoogleConsentDefaults,
} from "@/components/google-analytics";

import { RootProviders } from "@/providers";

import "@/styles/site.css";
import { StructuredData } from "@/features/website/onchain-suite/components";
import { generateMetadata } from "@/features/website/onchain-suite/config";
import {
  geistMono,
  instrumentSans,
  inter,
  jetbrainsMono,
  outfit,
} from "@/fonts/fonts";

export const metadata: Metadata = generateMetadata();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The font variables live on <html> so `:root` in globals.css can resolve
  // them (--font-sans/--font-mono reference them; a custom property is
  // substituted on the element that declares it, not on descendants).
  return (
    <html
      lang="en"
      className={`scroll-smooth ${instrumentSans.variable} ${geistMono.variable} ${inter.variable} ${outfit.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <StructuredData />
        <GoogleConsentDefaults />
      </head>
      <body className="antialiased" suppressHydrationWarning>
        <RootProviders>{children}</RootProviders>
        <Analytics />
        <SpeedInsights />
        <ClarityAnalytics />
        <DatabuddyAnalytics />
        <GoogleAnalytics />
        <ConsentBanner />
      </body>
    </html>
  );
}
