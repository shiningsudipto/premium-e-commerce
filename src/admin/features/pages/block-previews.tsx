"use client";

import { useState } from "react";
import { EyeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// Screenshots of how a block looks on the storefront, shown from a small eye button in the block
// library, the block inspector and on the carousel's style choices. The images live in
// public/block-previews/ and are captured from the real storefront.

export type BlockPreview = { key: string; label: string; hint: string; src: string };

export const BLOCK_PREVIEWS: Record<string, BlockPreview[]> = {
  carousel: [
    {
      key: "swipe-slides",
      label: "Swipe · Image slides",
      hint: "One large slide at a time with heading, text and link. Arrow buttons, swipe on phones, drag with the mouse.",
      src: "/block-previews/carousel-swipe-slides.jpg",
    },
    {
      key: "swipe-products",
      label: "Swipe · Products",
      hint: "A row of product cards (4 on large screens, 2 on phones) with arrow buttons, swipe and mouse drag.",
      src: "/block-previews/carousel-swipe-products.jpg",
    },
    {
      key: "scroll-slides",
      label: "On scroll · Image slides",
      hint: "Like the home page story: the section stays in place and the cards slide sideways as the shopper scrolls down.",
      src: "/block-previews/carousel-scroll-slides.jpg",
    },
    {
      key: "scroll-products",
      label: "On scroll · Products",
      hint: "Product cards that slide sideways as the shopper scrolls down; a swipeable row on phones.",
      src: "/block-previews/carousel-scroll-products.jpg",
    },
  ],
  before_after: [
    {
      key: "comparison-slider",
      label: "Comparison slider",
      hint: "Side-by-side comparison slider stacking two layers with a draggable divider, corner badges, and full keyboard accessibility.",
      src: "/block-previews/before-after.jpg",
    },
  ],
  blog_grid: [
    {
      key: "variations",
      label: "6 Card Variations",
      hint: "01 Classic Editorial · 02 Tinted Digest · 03 Frameless Editorial · 04 Editorial Overlay · 05 Typographic Essay · 06 Headline-First.",
      src: "/block-previews/6-blogs-variation-ui-preview.png",
    },
  ],
  product_grid: [
    {
      key: "variations",
      label: "6 Product Card Variations",
      hint: "01 Classic Editorial · 02 Atelier Framed · 03 Merchandising + Swatches · 04 Quick-Action · 05 Tinted Surface + Pill · 06 Editorial Overlay.",
      src: "/block-previews/6-products-variation-ui-preview.png",
    },
  ],
  button: [
    {
      key: "variations",
      label: "Button Variations",
      hint: "Primary, Secondary, Tonal, Ghost, Pill, With Arrow, Underline, and Charcoal—plus custom radius, colors, borders, and hover states.",
      src: "/block-previews/6-buttons-variation-ui-preview.png",
    },
  ],
  hero: [
    {
      key: "variations",
      label: "6 Hero Variations",
      hint: "01 Editorial Split · 02 Full-Bleed Overlay · 03 Tinted Centered · 04 Bento Grid · 05 Asymmetric Spotlight · 06 Architectural 50/50.",
      src: "/block-previews/6-hero-preview (1).png",
    },
  ],
  accordion: [
    {
      key: "variations",
      label: "3 Accordion Variations",
      hint: "01 Minimalist Hairline (+/−) · 02 Carded Separated (Outlined) · 03 Tinted Numbered (01, 02, 03).",
      src: "/block-previews/3-accordion-preview.png",
    },
  ],
  countdown: [
    {
      key: "variations",
      label: "5 Countdown Variations",
      hint: "01 Boxed Tiles · 02 Minimalist Tinted · 03 Deep Burgundy · 04 Circular Arc Rings · 05 Dotted Ring Dial.",
      src: "/block-previews/5-countdown-preview.png",
    },
  ],
  testimonial: [
    {
      key: "variations",
      label: "3 Testimonial Variations",
      hint: "01 Classic Editorial · 02 Centered Tinted · 03 Deep Burgundy.",
      src: "/block-previews/3-variation-testimonials-ui.png",
    },
  ],
  tabs: [
    {
      key: "variations",
      label: "2 Tab Variations",
      hint: "01 Editorial Underline Tabs · 02 Segmented Pill Tabs.",
      src: "/block-previews/2-tabs-ui-variations.png",
    },
  ],
};

export const hasPreview = (type: string) => !!BLOCK_PREVIEWS[type]?.length;

export function BlockPreviewButton({
  type,
  label,
  initial,
  className,
}: {
  type: string;
  // the block's name, for the button's label and the dialog title
  label: string;
  // which variant to show first
  initial?: string;
  className?: string;
}) {
  const previews = BLOCK_PREVIEWS[type];
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | undefined>(initial);
  if (!previews?.length) return null;
  const current = previews.find((p) => p.key === active) ?? previews[0]!;
  return (
    <>
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        aria-label={`Preview ${label}`}
        title="See how it looks"
        className={cn("text-muted-foreground hover:text-foreground", className)}
        onClick={(e) => {
          e.stopPropagation();
          setActive(initial);
          setOpen(true);
        }}
      >
        <EyeIcon />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{label}: how it looks</DialogTitle>
            <DialogDescription>{current.hint}</DialogDescription>
          </DialogHeader>
          {previews.length > 1 && (
            <div role="tablist" aria-label="Styles" className="flex flex-wrap gap-1.5">
              {previews.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  role="tab"
                  aria-selected={p.key === current.key}
                  onClick={() => setActive(p.key)}
                  className="rounded-md border px-2.5 py-1 text-xs outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-selected:border-primary aria-selected:bg-accent aria-selected:font-medium"
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto rounded-md border bg-muted/40">
            {/* eslint-disable-next-line @next/next/no-img-element -- static screenshots, shown at their own size */}
            <img src={current.src} alt={`${label}, ${current.label}`} className="block h-auto w-full" />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
