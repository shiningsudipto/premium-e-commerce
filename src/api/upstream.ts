import { env } from "../lib/env";
import type { MarketInfo, MarketRef } from "../lib/market";
import { buildTable, type RedirectRule, type RedirectTable } from "../lib/redirects";

// Plain fetch helpers for proxy.ts, which works with raw requests rather than the typed client.

export type ForwardContext = {
  market: MarketRef;
  channel: string;
  tenantHost?: string;
  // omitted when there is none: the API then starts its own correlation ID
  requestId?: string;
  clientIp?: string | null;
  userAgent?: string | null;
};

// Headers every API call carries (ADR 0002): market, locale, channel and the correlation ID.
// The API trusts one proxy hop, so the visitor's IP goes in X-Forwarded-For for rate limits.
export function contextHeaders(ctx: ForwardContext): Record<string, string> {
  const host = ctx.tenantHost ?? ctx.market.tenantHost;
  return {
    "x-market": ctx.market.market,
    "x-locale": ctx.market.locale,
    "x-channel": ctx.channel,
    ...(host ? { "x-tenant-host": host } : {}),
    ...(ctx.requestId ? { "x-request-id": ctx.requestId } : {}),
    ...(ctx.clientIp ? { "x-forwarded-for": ctx.clientIp } : {}),
    ...(ctx.userAgent ? { "user-agent": ctx.userAgent } : {}),
  };
}

// The rightmost X-Forwarded-For entry was added by the hop directly in front of this server.
export function clientIpOf(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for");
  return forwarded?.split(",").pop()?.trim() || headers.get("x-real-ip");
}

export const newRequestId = () => crypto.randomUUID();

// Markets for proxy.ts, kept in memory for a few minutes. If the API is unreachable the last
// known list is used, and before the first success only the default market is accepted.
type MarketCache = { markets: MarketInfo[]; fetchedAt: number };
const MARKETS_TTL_MS = 5 * 60_000;
const marketCache = globalThis as { __peMarkets?: Map<string, MarketCache> };

export async function proxyMarkets(fallback: MarketRef, tenantHost?: string): Promise<MarketInfo[]> {
  const key = tenantHost ?? "default";
  const store = (marketCache.__peMarkets ??= new Map());
  const cached = store.get(key);
  if (cached && Date.now() - cached.fetchedAt < MARKETS_TTL_MS) return cached.markets;
  try {
    const res = await fetch(`${env.API_URL}/v1/store/markets`, {
      cache: "no-store",
      headers: tenantHost ? { "x-tenant-host": tenantHost } : undefined,
      signal: AbortSignal.timeout(3_000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const markets = (await res.json()) as MarketInfo[];
    store.set(key, { markets, fetchedAt: Date.now() });
    return markets;
  } catch {
    return (
      cached?.markets ?? [
        { handle: fallback.market, defaultLocale: fallback.locale, locales: [fallback.locale], countries: [] },
      ]
    );
  }
}

// Redirect rules for proxy.ts, refreshed every minute so a new rule applies quickly without a
// lookup per request. If the API is down the last table is kept (or none before the first load).
const REDIRECTS_TTL_MS = 60_000;
const redirectCache = globalThis as { __peRedirects?: Map<string, { table: RedirectTable; fetchedAt: number }> };

export async function proxyRedirects(market: MarketRef, tenantHost?: string): Promise<RedirectTable> {
  const key = `${tenantHost ?? market.tenantHost ?? "default"}:${market.market}`;
  const store = (redirectCache.__peRedirects ??= new Map());
  const cached = store.get(key);
  if (cached && Date.now() - cached.fetchedAt < REDIRECTS_TTL_MS) return cached.table;
  try {
    const host = tenantHost ?? market.tenantHost;
    const res = await fetch(`${env.API_URL}/v1/store/redirects`, {
      cache: "no-store",
      headers: {
        "x-market": market.market,
        "x-locale": market.locale,
        ...(host ? { "x-tenant-host": host } : {}),
      },
      signal: AbortSignal.timeout(3_000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const table = buildTable((await res.json()) as RedirectRule[]);
    store.set(key, { table, fetchedAt: Date.now() });
    return table;
  } catch {
    const table = cached?.table ?? new Map();
    // don't retry on every request while the API is down
    store.set(key, { table, fetchedAt: Date.now() - REDIRECTS_TTL_MS + 10_000 });
    return table;
  }
}

// Store domains for proxy.ts, cached for 60 seconds so host canonicalization is fast
export type DomainsInfo = { primaryUrl: string; hosts: string[] };
export type DomainsResult =
  | { status: "ok"; domains: DomainsInfo }
  | { status: "not_found" }
  | { status: "suspended" }
  | { status: "error"; domains: DomainsInfo | null };
type DomainsCache = { result: DomainsResult; fetchedAt: number };
const DOMAINS_TTL_MS = 60_000;
const DENIED_TTL_MS = 5_000;
const domainsCache = globalThis as { __peDomains?: Map<string, DomainsCache> };

export function clearDomainsCache() {
  domainsCache.__peDomains?.clear();
}

export async function proxyDomains(tenantHost?: string): Promise<DomainsResult> {
  const key = tenantHost ?? "default";
  const store = (domainsCache.__peDomains ??= new Map());
  const cached = store.get(key);
  const ttl = cached && (cached.result.status === "not_found" || cached.result.status === "suspended")
    ? DENIED_TTL_MS
    : DOMAINS_TTL_MS;
  if (cached && Date.now() - cached.fetchedAt < ttl) return cached.result;
  try {
    const res = await fetch(`${env.API_URL}/v1/store/domains`, {
      cache: "no-store",
      headers: tenantHost ? { "x-tenant-host": tenantHost } : undefined,
      signal: AbortSignal.timeout(2_000),
    });
    if (res.status === 404) {
      const result: DomainsResult = { status: "not_found" };
      store.set(key, { result, fetchedAt: Date.now() });
      return result;
    }
    if (res.status === 403) {
      const result: DomainsResult = { status: "suspended" };
      store.set(key, { result, fetchedAt: Date.now() });
      return result;
    }
    if (!res.ok) throw new Error(String(res.status));
    const domains = (await res.json()) as DomainsInfo;
    const result: DomainsResult = { status: "ok", domains };
    store.set(key, { result, fetchedAt: Date.now() });
    return result;
  } catch {
    return cached?.result ?? { status: "error", domains: null };
  }
}

