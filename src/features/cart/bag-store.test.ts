import { afterEach, describe, expect, it, vi } from "vitest";
import type { MarketRef } from "../../lib/market";

// The header's bag count renders while the shop layout is prerendered, and RTK Query hooks
// dispatch on their first render. Cache Components refuses Date.now() there, which Redux
// Toolkit's development checks call for every action, so the store made during server rendering
// leaves them out; the browser's store keeps them.

const market = { market: "BD", locale: "en", segment: "bd-en" } as unknown as MarketRef;

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function freshStore() {
  vi.resetModules();
  const [{ makeBagStore }, { bagApi }] = await Promise.all([import("./bag-store"), import("./cart-api")]);
  return { store: makeBagStore(market), bagApi };
}

describe("bag store", () => {
  it("reads no clock on the server, where the layout is prerendered", async () => {
    // the test environment is Node: no window, as while rendering on the server
    const { store, bagApi } = await freshStore();
    const now = vi.spyOn(Date, "now");
    // what an RTK Query hook dispatches on its first render
    store.dispatch(bagApi.internalActions.internal_getRTKQSubscriptions());
    expect(now).not.toHaveBeenCalled();
  });

  it("keeps the development checks in the browser", async () => {
    vi.stubGlobal("window", {});
    const { store, bagApi } = await freshStore();
    const now = vi.spyOn(Date, "now");
    store.dispatch(bagApi.internalActions.internal_getRTKQSubscriptions());
    expect(now).toHaveBeenCalled();
  });
});
