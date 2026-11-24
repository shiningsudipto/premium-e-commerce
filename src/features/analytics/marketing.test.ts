import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { marketingAddToCart, marketingPurchase, marketingViewItem } from "./marketing";

// GA4 / Tag Manager / Meta Pixel events: GA4's e-commerce format in taka, sent only to the
// services on the page, and a purchase only once per order.

type Win = { gtag?: ReturnType<typeof vi.fn>; fbq?: ReturnType<typeof vi.fn>; dataLayer?: unknown[] };
let win: Win;
const store = new Map<string, string>();

beforeEach(() => {
  win = {};
  store.clear();
  vi.stubGlobal("window", win);
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
});
afterEach(() => vi.unstubAllGlobals());

const wallet = { id: "WALLET-1", name: "Leather Card Wallet", variant: "Tan", priceMinor: 250000, quantity: 2 };

describe("marketing events", () => {
  it("sends GA4 e-commerce events and Meta Pixel events, in taka", () => {
    win.gtag = vi.fn();
    win.fbq = vi.fn();
    marketingAddToCart("BDT", wallet);
    expect(win.gtag).toHaveBeenCalledWith("event", "add_to_cart", {
      currency: "BDT",
      value: 5000,
      items: [{ item_id: "WALLET-1", item_name: "Leather Card Wallet", item_variant: "Tan", price: 2500, quantity: 2 }],
    });
    expect(win.fbq).toHaveBeenCalledWith(
      "track",
      "AddToCart",
      expect.objectContaining({ content_ids: ["WALLET-1"], value: 5000, currency: "BDT" }),
    );
  });

  it("pushes to Tag Manager's data layer when GA4's own tag isn't on the page", () => {
    win.dataLayer = [];
    marketingViewItem("BDT", { ...wallet, quantity: 1 });
    expect(win.dataLayer).toEqual([
      { ecommerce: null },
      { event: "view_item", ecommerce: expect.objectContaining({ value: 2500 }) },
    ]);
  });

  it("does nothing when no service is set up", () => {
    expect(() => marketingViewItem("BDT", wallet)).not.toThrow();
  });

  it("reports a purchase once per order", () => {
    win.gtag = vi.fn();
    const order = {
      id: "o1",
      number: 1042,
      currency: "BDT",
      totalMinor: 512000,
      taxMinor: 66783,
      shippingMinor: 12000,
      items: [wallet],
    };
    marketingPurchase(order);
    marketingPurchase(order);
    expect(win.gtag).toHaveBeenCalledTimes(1);
    expect(win.gtag).toHaveBeenCalledWith(
      "event",
      "purchase",
      expect.objectContaining({ transaction_id: "1042", value: 5120, tax: 667.83, shipping: 120, currency: "BDT" }),
    );
  });
});
