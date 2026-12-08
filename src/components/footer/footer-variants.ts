export type FooterVariant = "default" | "dark-editorial" | "oxblood-signature" | "accent-cta";

export type FooterVariantOption = {
  value: FooterVariant;
  label: string;
  description: string;
};

export const FOOTER_VARIANTS: FooterVariantOption[] = [
  {
    value: "default",
    label: "Default · Classic Storefront",
    description: "Standard dark footer with brand logo, menu columns, payment badges, socials & language switcher",
  },
  {
    value: "dark-editorial",
    label: "01 · Dark Tobacco Editorial",
    description: "Warm tobacco multi-column layout with locale badges, newsletter capture & payment strip",
  },
  {
    value: "oxblood-signature",
    label: "02 · Oxblood Signature + Watermark",
    description: "Deep oxblood editorial footer with CTA headline, columns & oversized brand watermark",
  },
  {
    value: "accent-cta",
    label: "03 · Deep Teal CTA + Sitemap",
    description: "Top deep-teal CTA banner over a clean light sitemap grid and live status bar",
  },
];

export function isFooterVariant(value: unknown): value is FooterVariant {
  return typeof value === "string" && FOOTER_VARIANTS.some((v) => v.value === value);
}
