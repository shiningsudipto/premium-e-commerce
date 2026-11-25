import { afterEach, describe, expect, it, vi } from "vitest";

// serverApi runs while pages render, where Cache Components refuses Math.random(). openapi-fetch
// calls it for every request that goes through a middleware, so the context must travel as
// default headers instead.

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock("../lib/env", () => ({ env: { API_URL: "http://api.test", CHANNEL: "web" } }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("serverApi", () => {
  it("sends the market, channel, request ID and token without using randomness", async () => {
    const { serverApi } = await import("./server");
    vi.spyOn(Math, "random").mockImplementation(() => {
      throw new Error("Math.random() called while rendering");
    });
    let sent: Request | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (req: Request) => {
        sent = req;
        return new Response(JSON.stringify({ items: [] }), { headers: { "content-type": "application/json" } });
      }),
    );

    const market = { market: "BD", locale: "en", segment: "bd-en" } as never;
    await serverApi({ market, requestId: "req-1", token: "tok" }).POST("/v1/store/carts");

    expect(sent?.headers.get("x-market")).toBe("BD");
    expect(sent?.headers.get("x-locale")).toBe("en");
    expect(sent?.headers.get("x-channel")).toBe("web");
    expect(sent?.headers.get("x-request-id")).toBe("req-1");
    expect(sent?.headers.get("authorization")).toBe("Bearer tok");
  });

  it("leaves out the token and request ID when there are none", async () => {
    const { serverApi } = await import("./server");
    let sent: Request | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (req: Request) => {
        sent = req;
        return new Response("{}", { headers: { "content-type": "application/json" } });
      }),
    );
    await serverApi({ market: { market: "BD", locale: "bn", segment: "bd-bn" } as never }).POST("/v1/store/carts");
    expect(sent?.headers.get("authorization")).toBeNull();
    expect(sent?.headers.get("x-request-id")).toBeNull();
  });
});
