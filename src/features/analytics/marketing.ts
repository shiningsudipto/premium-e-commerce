// E-commerce events for Google Analytics 4 / Tag Manager and Meta Pixel, when they're set up in
// Settings → Tracking. Each call is a no-op for a service that isn't loaded, so callers don't need
// to know what's configured. Amounts are in major units (taka, not poisha), as those tools expect.

export type MarketingItem = {
  id: string;
  name: string;
  variant?: string;
  /** unit price, minor units */
  priceMinor: number;
  quantity: number;
};

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    gtag?: Gtag;
    dataLayer?: unknown[];
    fbq?: (...args: unknown[]) => void;
  }
}

const major = (minor: number) => Math.round(minor) / 100;

function gaItems(items: MarketingItem[]) {
  return items.map((i) => ({
    item_id: i.id,
    item_name: i.name,
    ...(i.variant ? { item_variant: i.variant } : {}),
    price: major(i.priceMinor),
    quantity: i.quantity,
  }));
}

function emit(event: string, ecommerce: Record<string, unknown>, pixel: [string, Record<string, unknown>]) {
  if (typeof window === "undefined") return;
  try {
    // GA4 (gtag.js)
    window.gtag?.("event", event, ecommerce);
    // Tag Manager listens for dataLayer events in GA4's e-commerce format
    if (window.dataLayer && !window.gtag) {
      window.dataLayer.push({ ecommerce: null });
      window.dataLayer.push({ event, ecommerce });
    }
    window.fbq?.("track", pixel[0], pixel[1]);
  } catch {
    // analytics must never break the shop
  }
}

export function marketingViewItem(currency: string, item: MarketingItem) {
  emit("view_item", { currency, value: major(item.priceMinor), items: gaItems([item]) }, [
    "ViewContent",
    {
      content_ids: [item.id],
      content_name: item.name,
      content_type: "product",
      value: major(item.priceMinor),
      currency,
    },
  ]);
}

export function marketingAddToCart(currency: string, item: MarketingItem) {
  const value = major(item.priceMinor * item.quantity);
  emit("add_to_cart", { currency, value, items: gaItems([item]) }, [
    "AddToCart",
    { content_ids: [item.id], content_name: item.name, content_type: "product", value, currency },
  ]);
}

// Once per order: refreshing the confirmation page doesn't count the sale again.
export function marketingPurchase(order: {
  id: string;
  number: string | number;
  currency: string;
  totalMinor: number;
  taxMinor?: number;
  shippingMinor?: number;
  items: MarketingItem[];
}) {
  if (typeof window === "undefined") return;
  const key = `pt-purchase:${order.id}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {
    // storage blocked: report it; a refresh may count it twice
  }
  emit(
    "purchase",
    {
      transaction_id: String(order.number),
      currency: order.currency,
      value: major(order.totalMinor),
      ...(order.taxMinor ? { tax: major(order.taxMinor) } : {}),
      ...(order.shippingMinor ? { shipping: major(order.shippingMinor) } : {}),
      items: gaItems(order.items),
    },
    [
      "Purchase",
      {
        content_ids: order.items.map((i) => i.id),
        content_type: "product",
        num_items: order.items.reduce((n, i) => n + i.quantity, 0),
        value: major(order.totalMinor),
        currency: order.currency,
      },
    ],
  );
}
