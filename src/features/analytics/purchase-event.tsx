"use client";

import { useEffect } from "react";
import { marketingPurchase, type MarketingItem } from "./marketing";

// The order confirmation page reports the sale to GA4 / Meta Pixel (when set up), once per order.
export function PurchaseEvent({
  order,
}: {
  order: {
    id: string;
    number: string | number;
    currency: string;
    totalMinor: number;
    taxMinor?: number;
    shippingMinor?: number;
    items: MarketingItem[];
  };
}) {
  useEffect(() => {
    marketingPurchase(order);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.id]);
  return null;
}
