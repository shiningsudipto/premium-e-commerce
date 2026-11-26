import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearRefreshCache } from "./src/lib/session/refresh";
import { proxy } from "./proxy";

const fetchMock = vi.fn<typeof fetch>();
const markets = [
  { handle: "bd", name: "Bangladesh", currency: "BDT", defaultLocale: "en", locales: ["en", "bn"], countries: ["BD"] },
  { handle: "in", name: "India", currency: "INR", defaultLocale: "en", locales: ["en"], countries: ["IN"] },
];
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const visit = (path: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(`http://shop.test${path}`, { headers }));
const location = async (path: string, headers?: Record<string, string>) =>
  (await visit(path, headers)).headers.get("location");

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  delete (globalThis as { __peMarkets?: unknown }).__peMarkets;
  clearRefreshCache();
  fetchMock.mockImplementation(async (url) =>
    String(url).endsWith("/v1/store/markets") ? json(200, markets) : json(404, {}),
  );
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("proxy.ts (spec §3.3)", () => {
  it("adds the market prefix from the cookie, then the country, then the default", async () => {
    expect(await location("/products/bag?color=tan", { cookie: "pe_market=bn-bd" })).toBe(
      "http://shop.test/bn-bd/products/bag?color=tan",
    );
    expect(await location("/", { "cf-ipcountry": "IN" })).toBe("http://shop.test/en-in");
    expect(await location("/")).toBe("http://shop.test/en-bd");
    // a locale the market doesn't offer counts as no prefix
    expect(await location("/bn-in/x")).toBe("http://shop.test/en-bd/bn-in/x");
  });

  it("passes the market, locale, channel and a correlation ID downstream and remembers the market", async () => {
    const res = await visit("/bn-bd/products");
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("x-middleware-request-x-market-segment")).toBe("bn-bd");
    expect(res.headers.get("x-middleware-request-x-locale")).toBe("bn");
    expect(res.headers.get("x-middleware-request-x-channel")).toBe("web");
    expect(res.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.cookies.get("pe_market")?.value).toBe("bn-bd");
  });

  it("refreshes an expired session through the API and passes its cookies on", async () => {
    const setCookies = new Headers();
    setCookies.append("set-cookie", "pe_at=a2; Path=/; HttpOnly; SameSite=Lax");
    setCookies.append("set-cookie", "pe_rt=r2; Path=/; HttpOnly; SameSite=Lax");
    fetchMock.mockImplementation(async (url) =>
      String(url).endsWith("/markets")
        ? json(200, markets)
        : new Response(JSON.stringify({ status: "authenticated" }), { status: 200, headers: setCookies }),
    );
    const res = await visit("/en-bd", { cookie: "pe_rt=r1; pe_market=en-bd" });
    const refresh = fetchMock.mock.calls.find(([url]) => String(url).endsWith("/v1/store/session/refresh"))!;
    expect(new Headers(refresh[1]!.headers).get("cookie")).toBe("pe_rt=r1");
    expect(res.cookies.get("pe_at")).toMatchObject({ value: "a2", httpOnly: true });
    expect(res.cookies.get("pe_rt")?.value).toBe("r2");
    // this render already sees the new session
    expect(res.headers.get("x-middleware-request-cookie")).toContain("pe_at=a2");
  });

  it("falls back to the default market when the API is unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    expect(await location("/en-bd")).toBeNull();
    expect(await location("/")).toBe("http://shop.test/en-bd");
  });

  it("redirects secondary domain visits to the primary domain when configured", async () => {
    fetchMock.mockImplementation(async (url) => {
      const u = String(url);
      if (u.endsWith("/v1/store/markets")) return json(200, markets);
      if (u.endsWith("/v1/store/domains")) {
        return json(200, {
          primaryUrl: "https://custombrand.com",
          hosts: ["subdomain.platform.app", "custombrand.com"],
        });
      }
      return json(404, {});
    });
    const req = new NextRequest("https://subdomain.platform.app/en-bd/products", {
      headers: { host: "subdomain.platform.app" },
    });
    const res = await proxy(req);
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://custombrand.com/en-bd/products");
  });

  it("passes platform signup paths directly and redirects pricing to market storefront", async () => {
    const signupRes = await proxy(new NextRequest("http://shop.test/signup"));
    expect(signupRes.headers.get("location")).toBeNull();
    const pricingRes = await proxy(new NextRequest("http://shop.test/pricing"));
    expect(pricingRes.headers.get("location")).toBe("http://shop.test/en-bd/pricing");
  });
});
