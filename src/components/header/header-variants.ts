export type HeaderVariant = "default" | "centered-editorial" | "saas-split" | "dark-search";

export type HeaderVariantOption = {
  value: HeaderVariant;
  label: string;
  description: string;
};

export const HEADER_VARIANTS: HeaderVariantOption[] = [
  {
    value: "default",
    label: "Default · Classic Storefront",
    description: "Logo left, centered navigation links with dropdowns, language, search, account & bag right",
  },
  {
    value: "centered-editorial",
    label: "01 · Centered Editorial",
    description: "3-column luxury layout with left navigation links, centered wordmark & right utility icons",
  },
  {
    value: "saas-split",
    label: "02 · SaaS Split + Primary CTA",
    description: "Brand + version badge left, centered links, secondary link & primary CTA button right",
  },
  {
    value: "dark-search",
    label: "03 · Dark Tobacco + Search",
    description: "Warm tobacco dark header with brand & language toggle, inline search bar, links & bag",
  },
];

export function isHeaderVariant(value: unknown): value is HeaderVariant {
  return typeof value === "string" && HEADER_VARIANTS.some((v) => v.value === value);
}
