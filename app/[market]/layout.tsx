import type { Metadata } from "next";
import { Figtree, Fraunces, Noto_Sans_Bengali } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { market } from "next/root-params";
import { env } from "@/src/lib/env";
import { FlagsProvider } from "@/src/lib/flags-client";
import { allSegments, parseMarketSegment } from "@/src/lib/market";
import { getMarketFlags, getMarkets, getStoreConfig, getTheme, primaryStoreUrl } from "@/src/lib/store-data";
import { TrackingBodyEnd, TrackingBodyStart, TrackingHead } from "@/src/components/tracking/tracking-scripts";
import { DEFAULT_FONT_STACKS, fontStackCss, googleFontsUrl, inlineCss, webFontFamilies } from "@/src/lib/theme";
import "../globals.css";

// The design's typefaces, self-hosted by next/font (no layout shift, no third-party request).
// Fraunces is variable in weight and optical size, with italics for the emphasized phrases.
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-fraunces",
  display: "swap",
});
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });
// Bengali glyphs for Bangla pages (the faces above are Latin only). Bengali subset only, so its
// unicode-range keeps it from loading unless Bengali text is on the page; not preloaded, and only
// placed in the font stacks for the bn locale (theme.ts fontStackCss).
const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  variable: "--font-bengali",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

// Root layout for every storefront page. proxy.ts guarantees a valid /{locale}-{market}/ prefix.

async function currentMarket() {
  return parseMarketSegment(await market()) ?? parseMarketSegment(env.DEFAULT_MARKET)!;
}

export async function generateStaticParams() {
  try {
    const segments = allSegments(await getMarkets());
    if (segments.length) return segments.map((segment) => ({ market: segment }));
  } catch {
    // API unreachable at build time: prerender the default market, others render on first visit
  }
  return [{ market: env.DEFAULT_MARKET }];
}

export async function generateMetadata(): Promise<Metadata> {
  const ref = await currentMarket();
  const [config, theme, primaryUrl] = await Promise.all([getStoreConfig(ref), getTheme(), primaryStoreUrl()]);
  return {
    metadataBase: new URL(primaryUrl),
    title: { default: config.storeName, template: `%s · ${config.storeName}` },
    icons: theme?.faviconUrl ? [{ url: theme.faviconUrl }] : undefined,
    openGraph: { siteName: config.storeName, images: theme?.socialImageUrl ? [theme.socialImageUrl] : undefined },
    // Search Console / Bing Webmaster ownership checks (Settings → Tracking)
    verification: {
      ...(config.tracking.googleVerification ? { google: config.tracking.googleVerification } : {}),
      ...(config.tracking.bingVerification ? { other: { "msvalidate.01": config.tracking.bingVerification } } : {}),
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[market]">) {
  const ref = await currentMarket();
  const [theme, flags, t, config] = await Promise.all([
    getTheme(ref),
    getMarketFlags(ref),
    getTranslations("common"),
    getStoreConfig(ref),
  ]);
  const fonts = theme
    ? googleFontsUrl(webFontFamilies(theme.tokens.typography.fontBody, theme.tokens.typography.fontHeading))
    : null;
  const bengali = ref.locale === "bn";
  const { fontBody, fontHeading } = theme?.tokens.typography ?? DEFAULT_FONT_STACKS;
  const fontStacks = fontStackCss(fontBody, fontHeading, { bengali });

  return (
    <html
      lang={ref.locale}
      data-market={ref.market}
      className={`${fraunces.variable} ${figtree.variable} ${notoBengali.variable}`}
      suppressHydrationWarning
    >
      <head>
        {fonts && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
            <link rel="stylesheet" href={fonts} />
          </>
        )}
        {theme && (
          <style
            id="theme-tokens"
            dangerouslySetInnerHTML={{
              __html: inlineCss(theme.css + fontStacks),
            }}
          />
        )}
        {/* before a theme is activated, Bangla pages still need the Bengali face in the default stacks */}
        {!theme && bengali && <style id="font-stacks" dangerouslySetInnerHTML={{ __html: fontStacks }} />}
        {theme?.customCss && (
          <style id="theme-custom" dangerouslySetInnerHTML={{ __html: inlineCss(theme.customCss) }} />
        )}
        <TrackingHead tracking={config.tracking} />
      </head>
      <body className="pt flex min-h-dvh flex-col" suppressHydrationWarning>
        <TrackingBodyStart tracking={config.tracking} />
        <a className="skip-link" href="#main">
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider>
          <FlagsProvider flags={flags}>{children}</FlagsProvider>
        </NextIntlClientProvider>
        <TrackingBodyEnd tracking={config.tracking} />
      </body>
    </html>
  );
}
