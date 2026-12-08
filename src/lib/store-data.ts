import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { serverApi } from "../api/server";
import { ApiError, unwrap } from "../api/errors";
import { env } from "./env";
import { parseMarketSegment, type MarketRef } from "./market";

// Shared storefront data, cached on the server and revalidated by tag when the API's worker
// calls /api/revalidate (spec §3.5). The tags match premium-ec-backend's tagsFor().

const defaultMarket = () => parseMarketSegment(env.DEFAULT_MARKET)!;

export async function getStoreConfig(market: MarketRef) {
  "use cache";
  cacheTag("config");
  cacheLife("hours");
  try {
    return await unwrap(serverApi({ market }).GET("/v1/store/config"));
  } catch {
    return {
      storeName: "Voryntis",
      supportEmail: "support@premiumecom.shop",
      guestCheckout: true,
      productActivity: false,
      tracking: {
        ga4: "",
        gtm: "",
        clarity: "",
        metaPixel: "",
        googleVerification: "",
        bingVerification: "",
        customHead: "",
        customBody: "",
      },
      announcement: {
        enabled: true,
        messages: [],
      },
      header: {
        variant: "default" as const,
        badgeText: "",
        ctaLabel: "",
        ctaUrl: "",
        secondaryLabel: "",
        secondaryUrl: "",
        searchPlaceholder: "",
        bgColor: "",
        textColor: "",
        accentColor: "",
        accentTextColor: "",
      },
      productCardStyle: "default" as const,
      productCardLabels: {
        add: "",
        details: "",
        shopNow: "",
        quickView: "",
      },
      footer: {
        variant: "default" as const,
        newsletterEnabled: true,
        newsletterHeading: "",
        newsletterDescription: "",
        ctaEyebrow: "",
        ctaHeading: "",
        ctaPrimaryLabel: "",
        ctaPrimaryUrl: "",
        ctaSecondaryLabel: "",
        ctaSecondaryUrl: "",
        showWatermark: true,
        watermarkText: "",
        statusText: "",
        bgColor: "",
        textColor: "",
        accentColor: "",
        accentTextColor: "",
        logoUrl: "",
        brandBlurb: "",
        brandTagline: "",
        address: "",
        paymentMarks: [],
        socials: [],
      },
      market: {
        handle: "bd",
        currency: "BDT",
        locales: ["en", "bn"],
        defaultLocale: "en",
        taxInclusive: true,
      },
      locale: "en",
    };
  }
}

export async function getMarkets() {
  "use cache";
  cacheTag("config");
  cacheLife("hours");
  try {
    return await unwrap(serverApi({ market: defaultMarket() }).GET("/v1/store/markets"));
  } catch {
    return [];
  }
}

// Flags evaluated for an anonymous shopper in this market. Shopper-specific targeting
// (customer IDs, groups, percentages) goes through getFlags() in flags.ts instead.
export async function getMarketFlags(market: MarketRef) {
  "use cache";
  cacheTag("config");
  cacheLife("minutes");
  try {
    return await unwrap(serverApi({ market }).GET("/v1/store/flags"));
  } catch {
    return [];
  }
}

// The channel's active theme, or null before one is activated (the CSS defaults apply then).
export async function getTheme(market: MarketRef = defaultMarket()) {
  "use cache";
  cacheTag("theme");
  cacheLife("hours");
  try {
    return await unwrap(serverApi({ market }).GET("/v1/store/theme", { params: { query: {} } }));
  } catch {
    return null;
  }
}

export type StoreConfig = Awaited<ReturnType<typeof getStoreConfig>>;
export type Theme = NonNullable<Awaited<ReturnType<typeof getTheme>>>;

// The store's active domains and primary canonical URL
export async function getStoreDomains() {
  "use cache";
  cacheTag("domains", "config");
  cacheLife("hours");
  try {
    return await unwrap(serverApi({ market: defaultMarket() }).GET("/v1/store/domains"));
  } catch {
    return { primaryUrl: env.SITE_URL, hosts: [] };
  }
}

export async function primaryStoreUrl(): Promise<string> {
  const domains = await getStoreDomains();
  return domains.primaryUrl || env.SITE_URL;
}

