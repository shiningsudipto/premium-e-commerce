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
        <DialogContent className="sm:max-w-4xl">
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
          <div className="overflow-hidden rounded-md border bg-muted/40">
            {/* eslint-disable-next-line @next/next/no-img-element -- static screenshots, shown at their own size */}
            <img src={current.src} alt={`${label}, ${current.label}`} className="block h-auto w-full" />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
