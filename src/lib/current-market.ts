import "server-only";
import { headers } from "next/headers";
import { market } from "next/root-params";
import { env } from "./env";
import { parseMarketSegment, type MarketRef } from "./market";

// The market of the page being rendered, from the /{locale}-{market}/ root segment. proxy.ts
// guarantees a valid one; the default is a fallback for code outside the [market] tree.
export async function currentMarket(): Promise<MarketRef> {
  const h = await headers();
  const rawHost = h.get("x-forwarded-host") ?? h.get("host");
  const tenantHost = rawHost?.split(",")[0]?.trim().replace(/:\d+$/, "").toLowerCase() || undefined;
  const ref = parseMarketSegment(await market()) ?? parseMarketSegment(env.DEFAULT_MARKET)!;
  return { ...ref, ...(tenantHost ? { tenantHost } : {}) };
}
