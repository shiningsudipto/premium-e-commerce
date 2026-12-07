import "server-only";
import { headers } from "next/headers";
import { market } from "next/root-params";
import { env } from "./env";
import { parseMarketSegment, type MarketRef } from "./market";

// The market of the page being rendered, from the /{locale}-{market}/ root segment. proxy.ts
// guarantees a valid one; the default is a fallback for code outside the [market] tree.
export async function currentMarket(): Promise<MarketRef> {
  return parseMarketSegment(await market()) ?? parseMarketSegment(env.DEFAULT_MARKET)!;
}

// Tenant-aware market for components inside a <Suspense> boundary.
export async function currentTenantMarket(): Promise<MarketRef> {
  const [h, ref] = await Promise.all([headers(), currentMarket()]);
  const rawHost = h.get("x-forwarded-host") ?? h.get("host");
  const tenantHost = rawHost?.split(",")[0]?.trim().replace(/:\d+$/, "").toLowerCase() || undefined;
  return { ...ref, ...(tenantHost ? { tenantHost } : {}) };
}
