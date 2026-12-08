export type ProductCardStyle =
  | "default"
  | "editorial"
  | "framed"
  | "merchandising"
  | "quick_select"
  | "tinted_pill"
  | "overlay";

export type ProductCardStyleOption = {
  value: ProductCardStyle;
  label: string;
  description: string;
};

export type ProductCardLabels = {
  add: string;
  details: string;
  shopNow: string;
  quickView: string;
};

export const PRODUCT_CARD_STYLES: ProductCardStyleOption[] = [
  { value: "default", label: "Default", description: "Storefront standard card with second-angle hover" },
  { value: "editorial", label: "01 · Classic Editorial", description: "White card, 4:3 image, price & Add to Bag footer" },
  { value: "framed", label: "02 · Atelier Framed", description: "Padded frame, inline price, full-width Add to Bag" },
  { value: "merchandising", label: "03 · Merchandising + Swatches", description: "Top-left badge, swatches, Details + Add to Bag" },
  { value: "quick_select", label: "04 · Quick-Action", description: "Swatches & full-width outlined Add to Bag" },
  { value: "tinted_pill", label: "05 · Tinted Surface + Pill", description: "Warm #F2ECE4 card, centered text, pill CTA" },
  { value: "overlay", label: "06 · Editorial Overlay", description: "Full-bleed image, dark gradient, white overlay CTA" },
];

export function isProductCardStyle(value: unknown): value is ProductCardStyle {
  return typeof value === "string" && PRODUCT_CARD_STYLES.some((s) => s.value === value);
}
