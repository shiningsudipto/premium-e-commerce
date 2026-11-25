import type { MetadataRoute } from "next";
import { env, isProduction } from "@/src/lib/env";
import { primaryStoreUrl } from "@/src/lib/store-data";

// Crawl the shop, not the shopper's own pages, search results or the back office. Anything
// other than production (previews, staging) asks not to be indexed at all.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const primaryUrl = await primaryStoreUrl();
  if (!isProduction || !primaryUrl.startsWith("https://")) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/*/account", "/*/cart", "/*/checkout", "/*/search"],
    },
    sitemap: new URL("/sitemap.xml", primaryUrl).toString(),
    host: primaryUrl,
  };
}

