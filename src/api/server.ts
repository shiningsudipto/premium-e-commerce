import "server-only";
import createClient from "openapi-fetch";
import { cookies, headers } from "next/headers";
import { env } from "../lib/env";
import { parseMarketSegment, type MarketRef } from "../lib/market";
import { COOKIE } from "../lib/session/cookies";
import { contextHeaders } from "./upstream";
import type { paths } from "./schema";

export type ApiContext = { market: MarketRef; requestId?: string; token?: string | null };

// Typed client for Server Components and Server Functions. Types come only from the generated
// OpenAPI schema (`npm run api:generate`).
//
// The context goes in as default headers rather than a middleware: openapi-fetch gives every
// request through middleware a Math.random() ID, and Cache Components refuses randomness while
// rendering ("encountered the unstable value Math.random() while prerendering").
export function serverApi(ctx: ApiContext) {
  return createClient<paths>({
    baseUrl: env.API_URL,
    headers: {
      ...contextHeaders({
        market: ctx.market,
        channel: env.CHANNEL,
        // never generated here, for the same reason (proxy.ts normally provides the ID; without
        // one the API makes its own)
        requestId: ctx.requestId,
      }),
      ...(ctx.token ? { authorization: `Bearer ${ctx.token}` } : {}),
    },
  });
}

// Per-request context: proxy.ts sets the market and correlation ID headers, and keeps the
// session cookies fresh. Reading it makes the caller dynamic, so it belongs behind <Suspense>.
export async function requestContext(): Promise<ApiContext & { kind: "customer" | "guest" | null }> {
  const [h, c] = await Promise.all([headers(), cookies()]);
  const rawHost = h.get("x-forwarded-host") ?? h.get("host");
  const tenantHost = rawHost?.split(",")[0]?.trim().replace(/:\d+$/, "").toLowerCase() || undefined;
  const parsed = parseMarketSegment(h.get("x-market-segment")) ?? parseMarketSegment(env.DEFAULT_MARKET)!;
  const market = { ...parsed, ...(tenantHost ? { tenantHost } : {}) };
  const customer = c.get(COOKIE.access)?.value;
  const guest = c.get(COOKIE.guest)?.value;
  return {
    market,
    requestId: h.get("x-request-id") ?? undefined,
    token: customer ?? guest ?? null,
    kind: customer ? "customer" : guest ? "guest" : null,
  };
}
