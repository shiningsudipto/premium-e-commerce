"use client";

import { useEffect, useState } from "react";
import { CheckIcon, EyeIcon, ShoppingBagIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  PRODUCT_CARD_STYLES,
  type ProductCardLabels,
  type ProductCardStyle,
} from "../../../blocks/product-shelf/product-card-styles";

function CardPreviewArt({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#EFE7DC] via-[#E5D7C6] to-[#D4BFA8]",
        className,
      )}
    >
      <div className="size-10 rounded-full bg-white/65 shadow-sm ring-1 ring-[#4D0F28]/15" />
    </div>
  );
}

function PreviewSwatches() {
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      <span className="size-2.5 rounded-full bg-[#4D0F28] ring-1 ring-black/15" />
      <span className="size-2.5 rounded-full bg-[#C49A6C] ring-1 ring-black/15" />
      <span className="size-2.5 rounded-full bg-[#2F3E46] ring-1 ring-black/15" />
    </div>
  );
}

function StyleMiniPreview({ style, labels }: { style: ProductCardStyle; labels: ProductCardLabels }) {
  const addText = labels.add.trim() || "Quick add";
  const detailsText = labels.details.trim() || "Details";
  const shopText = labels.shopNow.trim() || "Shop Now";
  const quickViewText = labels.quickView.trim() || "Quick View →";

  if (style === "editorial") {
    return (
      <div className="flex flex-col overflow-hidden rounded-lg border border-[#E6DFD5] bg-white text-left">
        <CardPreviewArt className="aspect-[4/3] w-full" />
        <div className="flex flex-col gap-2.5 p-3">
          <div>
            <span className="block text-[9px] font-semibold uppercase tracking-wider text-[#4D0F28]">Atelier</span>
            <span className="block text-xs font-semibold text-[#1F1A17]">Silk Kurta Set</span>
          </div>
          <div className="flex items-center justify-between border-t border-[#E6DFD5] pt-2">
            <span className="text-xs font-semibold text-[#1F1A17] tabular-nums">৳4,800</span>
            <span className="rounded bg-[#4D0F28] px-2 py-1 text-[10px] font-semibold text-white">{addText}</span>
          </div>
        </div>
      </div>
    );
  }

  if (style === "framed") {
    return (
      <div className="flex flex-col gap-2.5 rounded-lg border border-[#E6DFD5] bg-white p-2.5 text-left">
        <CardPreviewArt className="aspect-[4/3] w-full rounded-md border border-[#E6DFD5]" />
        <div className="px-0.5">
          <span className="block text-[9px] font-semibold uppercase tracking-wider text-[#4D0F28]">Atelier</span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-xs font-semibold text-[#1F1A17]">Silk Kurta Set</span>
            <span className="text-xs font-semibold text-[#1F1A17] tabular-nums">৳4,800</span>
          </div>
        </div>
        <span className="w-full rounded bg-[#4D0F28] py-1.5 text-center text-[10px] font-semibold text-white">
          {addText}
        </span>
      </div>
    );
  }

  if (style === "merchandising") {
    return (
      <div className="flex flex-col overflow-hidden rounded-lg border border-[#E6DFD5] bg-white text-left">
        <div className="relative">
          <CardPreviewArt className="aspect-[4/3] w-full" />
          <span className="absolute top-2 left-2 rounded border border-[#E6DFD5] bg-white px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#4D0F28]">
            New
          </span>
        </div>
        <div className="flex flex-col gap-2.5 p-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-xs font-semibold text-[#1F1A17]">Silk Kurta Set</span>
              <span className="text-xs font-semibold text-[#1F1A17] tabular-nums">৳4,800</span>
            </div>
            <PreviewSwatches />
          </div>
          <div className="grid grid-cols-2 gap-1.5 border-t border-[#E6DFD5] pt-2">
            <span className="truncate rounded border border-[#E6DFD5] bg-white px-1 py-1 text-center text-[10px] font-semibold text-[#1F1A17]">
              {detailsText}
            </span>
            <span className="truncate rounded bg-[#4D0F28] px-1 py-1 text-center text-[10px] font-semibold text-white">
              {addText}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (style === "quick_select") {
    return (
      <div className="flex flex-col overflow-hidden rounded-lg border border-[#E6DFD5] bg-white text-left">
        <CardPreviewArt className="aspect-[4/3] w-full" />
        <div className="flex flex-col gap-2.5 p-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-xs font-semibold text-[#1F1A17]">Silk Kurta Set</span>
              <span className="text-xs font-semibold text-[#1F1A17] tabular-nums">৳4,800</span>
            </div>
            <PreviewSwatches />
          </div>
          <span className="w-full rounded border border-[#E6DFD5] bg-white py-1.5 text-center text-[10px] font-semibold text-[#1F1A17]">
            {addText}
          </span>
        </div>
      </div>
    );
  }

  if (style === "tinted_pill") {
    return (
      <div className="flex flex-col items-center gap-2.5 rounded-lg border border-[#E6DFD5] bg-[#F2ECE4] p-3 text-center">
        <CardPreviewArt className="aspect-[4/3] w-full rounded-md border border-[#E6DFD5] bg-white" />
        <div>
          <span className="block text-xs font-semibold text-[#1F1A17]">Silk Kurta Set</span>
          <span className="block text-xs font-semibold text-[#4D0F28] tabular-nums">৳4,800</span>
        </div>
        <span className="w-full rounded-full bg-[#4D0F28] py-1.5 text-center text-[10px] font-semibold text-white">
          {shopText}
        </span>
      </div>
    );
  }

  if (style === "overlay") {
    return (
      <div className="relative flex min-h-[196px] flex-col justify-end overflow-hidden rounded-lg border border-[#E6DFD5] bg-[#1F1A17] p-3 text-left">
        <CardPreviewArt className="absolute inset-0" />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#1F1A17]/90 via-[#1F1A17]/40 to-transparent"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col gap-2">
          <div className="flex items-end justify-between gap-2">
            <div>
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-[#FFECEF]">New</span>
              <span className="block text-xs font-semibold text-white">Silk Kurta Set</span>
            </div>
            <span className="text-xs font-semibold text-white tabular-nums">৳4,800</span>
          </div>
          <span className="w-full rounded bg-white py-1.5 text-center text-[10px] font-semibold text-[#1F1A17]">
            {quickViewText}
          </span>
        </div>
      </div>
    );
  }

  // Default storefront card
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] p-2.5 text-left">
      <div className="relative">
        <CardPreviewArt className="aspect-[4/3] w-full rounded-md" />
        <span className="absolute top-2 left-2 rounded-full bg-white/90 px-1.5 py-0.5 text-[9px] font-semibold text-[#4D0F28]">
          New
        </span>
        <span className="absolute right-2 bottom-2 flex size-6 items-center justify-center rounded-full bg-white text-[#4D0F28] shadow-sm">
          <ShoppingBagIcon className="size-3" aria-hidden />
        </span>
      </div>
      <div className="flex flex-col gap-1 px-0.5">
        <span className="text-xs font-semibold text-[#1F1A17]">Silk Kurta Set</span>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#1F1A17] tabular-nums">৳4,800</span>
          <PreviewSwatches />
        </div>
      </div>
    </div>
  );
}

export function ProductCardStylePreviewDialog({
  value,
  labels,
  disabled,
  onSelect,
  onSaveLabels,
}: {
  value: ProductCardStyle;
  labels: ProductCardLabels;
  disabled?: boolean;
  onSelect: (style: ProductCardStyle) => void | Promise<void>;
  onSaveLabels: (labels: ProductCardLabels) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ProductCardLabels>(labels);
  const [savingLabels, setSavingLabels] = useState(false);

  useEffect(() => {
    if (open) setDraft(labels);
  }, [open, labels]);

  const dirty =
    draft.add !== labels.add ||
    draft.details !== labels.details ||
    draft.shopNow !== labels.shopNow ||
    draft.quickView !== labels.quickView;

  async function handleSaveLabels() {
    setSavingLabels(true);
    try {
      await onSaveLabels(draft);
    } finally {
      setSavingLabels(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button type="button" variant="outline" size="sm" disabled={disabled}>
            <EyeIcon /> Style &amp; labels
          </Button>
        }
      />
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Product Card Styles &amp; Button Labels</DialogTitle>
          <DialogDescription>
            Customize card button labels (leave empty for defaults) and click a card style to set it for the /products page.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border bg-muted/30 p-3.5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold">Button labels</span>
            <Button
              type="button"
              size="sm"
              disabled={disabled || savingLabels || !dirty}
              onClick={handleSaveLabels}
            >
              {savingLabels ? "Saving…" : "Save labels"}
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="card-label-add" className="text-[11px]">
                Add / Quick add
              </Label>
              <Input
                id="card-label-add"
                value={draft.add}
                maxLength={40}
                placeholder="Quick add"
                onChange={(e) => setDraft((d) => ({ ...d, add: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="card-label-details" className="text-[11px]">
                Details (Style 03)
              </Label>
              <Input
                id="card-label-details"
                value={draft.details}
                maxLength={40}
                placeholder="Details"
                onChange={(e) => setDraft((d) => ({ ...d, details: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="card-label-shop" className="text-[11px]">
                Shop Now (Style 05)
              </Label>
              <Input
                id="card-label-shop"
                value={draft.shopNow}
                maxLength={40}
                placeholder="Shop Now"
                onChange={(e) => setDraft((d) => ({ ...d, shopNow: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="card-label-quickview" className="text-[11px]">
                Quick View (Style 06)
              </Label>
              <Input
                id="card-label-quickview"
                value={draft.quickView}
                maxLength={40}
                placeholder="Quick View →"
                onChange={(e) => setDraft((d) => ({ ...d, quickView: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2 lg:grid-cols-3">
          {PRODUCT_CARD_STYLES.map((style) => {
            const active = style.value === value;
            return (
              <button
                key={style.value}
                type="button"
                disabled={disabled}
                onClick={async () => {
                  await onSelect(style.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-xl border p-3 text-left transition-all hover:border-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
                  active ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-card",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{style.label}</span>
                  {active && (
                    <Badge variant="default" className="gap-1 text-[10px]">
                      <CheckIcon className="size-3" /> Active
                    </Badge>
                  )}
                </div>
                <div className="rounded-lg bg-[#FAF7F2] p-2.5">
                  <StyleMiniPreview style={style.value} labels={draft} />
                </div>
                <p className="text-[11px] leading-snug text-muted-foreground">{style.description}</p>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
