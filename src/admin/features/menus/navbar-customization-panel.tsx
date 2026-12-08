"use client";

import { useEffect, useState } from "react";
import { CheckIcon, PaletteIcon, SaveIcon, SearchIcon, ShoppingBagIcon, UserIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  HEADER_VARIANTS,
  isHeaderVariant,
  type HeaderVariant,
} from "../../../components/header/header-variants";
import { Can } from "../../components/can";
import { notifyError, notifySaved } from "../../lib/notify";
import {
  useGetV1AdminSettingsQuery,
  usePutV1AdminSettingsKeyMutation,
  type GetV1AdminSettingsApiResponse,
} from "../../store/api.generated";

type NavbarForm = {
  variant: HeaderVariant;
  badgeText: string;
  ctaLabel: string;
  ctaUrl: string;
  secondaryLabel: string;
  secondaryUrl: string;
  searchPlaceholder: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  accentTextColor: string;
};

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function readSetting<T>(list: GetV1AdminSettingsApiResponse | undefined, key: string, fallback: T): T {
  const entry = list?.find((s) => s.key === key);
  const val = entry?.values.find((v) => v.scope === "global")?.value ?? entry?.default;
  return (val === undefined || val === null ? fallback : val) as T;
}

function ColorField({
  id,
  label,
  value,
  fallbackHex,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  fallbackHex: string;
  onChange: (next: string) => void;
}) {
  const safeValue = value ?? "";
  const pickerHex = HEX_COLOR.test(safeValue) ? safeValue : fallbackHex;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={pickerHex}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-10 shrink-0 cursor-pointer rounded border bg-background p-0.5"
        />
        <Input
          id={id}
          maxLength={16}
          value={safeValue}
          placeholder={fallbackHex}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono text-xs"
        />
        {safeValue && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")} className="shrink-0 px-2 text-xs">
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}

function NavbarMiniPreview({ variant, form }: { variant: HeaderVariant; form: NavbarForm }) {
  const bg = (form.bgColor ?? "").trim();
  const fg = (form.textColor ?? "").trim();
  const ac = (form.accentColor ?? "").trim();
  const acFg = (form.accentTextColor ?? "").trim();
  const badgeText = (form.badgeText ?? "").trim() || "v2.4";
  const ctaLabel = (form.ctaLabel ?? "").trim() || "Start Free Trial";
  const secondaryLabel = (form.secondaryLabel ?? "").trim() || "Store Admin";
  const searchPlaceholder = (form.searchPlaceholder ?? "").trim() || "Search products, collections...";

  const rootStyle = {
    ...(bg ? { backgroundColor: bg } : {}),
    ...(fg ? { color: fg } : {}),
  };
  const fgStyle = fg ? { color: fg } : undefined;
  const mutedStyle = fg ? { color: fg, opacity: 0.78 } : undefined;
  const accentStyle = {
    ...(ac ? { backgroundColor: ac } : {}),
    ...(acFg ? { color: acFg } : {}),
  };

  if (variant === "centered-editorial") {
    return (
      <div
        style={rootStyle}
        className="overflow-hidden rounded-md border border-[#E6DFD5] bg-white px-3 py-2.5 text-[#1F1A17]"
      >
        <div className="grid grid-cols-3 items-center gap-2">
          <div style={mutedStyle} className="flex items-center gap-2.5 text-[9px] font-medium text-[#6B625C]">
            <span style={fgStyle} className="text-[#1F1A17]">
              Collections
            </span>
            <span>Journal</span>
            <span>About</span>
          </div>
          <div style={fgStyle} className="text-center font-serif text-xs font-semibold text-[#1F1A17]">
            Voryntis
          </div>
          <div style={mutedStyle} className="flex items-center justify-end gap-1.5 text-[8px] text-[#6B625C]">
            <span className="rounded border border-[#E6DFD5] bg-[#F2ECE4] px-1.5 py-0.5 font-mono text-[#1F1A17]">
              EN / BN
            </span>
            <SearchIcon className="size-3" />
            <UserIcon className="size-3" />
            <span className="inline-flex items-center gap-1 rounded border border-[#E6DFD5] bg-[#F2ECE4] px-1.5 py-0.5 font-semibold text-[#1F1A17]">
              <ShoppingBagIcon className="size-2.5 text-[#4D0F28]" /> 2
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "saas-split") {
    return (
      <div
        style={rootStyle}
        className="overflow-hidden rounded-md border border-[#E6DFD5] bg-white px-3 py-2.5 text-[#1F1A17]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span
              style={accentStyle}
              className="flex size-5 items-center justify-center rounded bg-[#4D0F28] font-serif text-[10px] font-bold text-white"
            >
              V
            </span>
            <span style={fgStyle} className="font-serif text-xs font-semibold text-[#1F1A17]">
              Voryntis
            </span>
            <span className="rounded border border-[#E6DFD5] bg-[#F2ECE4] px-1.5 py-0.5 font-mono text-[8px] text-[#006E65]">
              {badgeText}
            </span>
          </div>
          <div style={mutedStyle} className="flex items-center gap-2 text-[9px] text-[#6B625C]">
            <span style={fgStyle} className="border-b border-[#4D0F28] font-medium text-[#4D0F28]">
              Platform
            </span>
            <span>Templates</span>
            <span>Pricing</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span style={mutedStyle} className="text-[8px] font-semibold text-[#6B625C]">
              {secondaryLabel}
            </span>
            <span
              style={accentStyle}
              className="rounded bg-[#4D0F28] px-2 py-1 text-[8px] font-semibold whitespace-nowrap text-white"
            >
              {ctaLabel}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "dark-search") {
    return (
      <div
        style={rootStyle}
        className="overflow-hidden rounded-md border border-[#B89C82]/50 bg-[#3B281C] px-3 py-2.5 text-[#F6E1CE]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex shrink-0 items-center gap-2">
            <span style={fgStyle} className="font-serif text-xs font-semibold text-[#F6E1CE]">
              Voryntis
            </span>
            <span className="inline-flex rounded border border-[#B89C82]/60 bg-[#533A2A] p-0.5 font-mono text-[7px]">
              <span className="rounded-sm bg-[#F6E1CE] px-1 font-semibold text-[#3B281C]">EN</span>
              <span className="px-1 text-[#D6C0AA]">বাং</span>
            </span>
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-1 rounded border border-[#B89C82]/50 bg-[#533A2A] px-2 py-1 text-[8px] text-[#D6C0AA]">
            <SearchIcon className="size-2.5 shrink-0" />
            <span className="truncate">{searchPlaceholder}</span>
          </div>
          <div style={fgStyle} className="flex shrink-0 items-center gap-2 text-[8px] text-[#F6E1CE]">
            <span>Shop</span>
            <span>About</span>
            <span
              style={accentStyle}
              className="inline-flex items-center gap-1 rounded bg-[#F6E1CE] px-1.5 py-0.5 font-semibold text-[#2A2522]"
            >
              <ShoppingBagIcon className="size-2.5" /> Bag (0)
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Default · Classic Storefront
  return (
    <div
      style={rootStyle}
      className="overflow-hidden rounded-md border border-[#E6DFD5] bg-[#FBF6EF] px-3 py-2.5 text-[#2A2522]"
    >
      <div className="flex items-center justify-between gap-2">
        <span style={fgStyle} className="font-serif text-xs font-semibold text-[#2A2522]">
          Voryntis
        </span>
        <div style={mutedStyle} className="flex items-center gap-2.5 text-[9px] text-[#62564E]">
          <span>Products</span>
          <span>Bags</span>
          <span>About</span>
          <span>Pricing</span>
        </div>
        <div style={mutedStyle} className="flex items-center gap-1.5 text-[8px] text-[#62564E]">
          <span>EN</span>
          <SearchIcon className="size-3" />
          <UserIcon className="size-3" />
          <ShoppingBagIcon className="size-3" />
        </div>
      </div>
    </div>
  );
}

export function NavbarCustomizationPanel() {
  const settings = useGetV1AdminSettingsQuery({});
  const [saveSetting, saveState] = usePutV1AdminSettingsKeyMutation();

  const initial: NavbarForm = {
    variant: isHeaderVariant(readSetting(settings.data, "header.variant", "default"))
      ? (readSetting(settings.data, "header.variant", "default") as HeaderVariant)
      : "default",
    badgeText: readSetting(settings.data, "header.badge_text", ""),
    ctaLabel: readSetting(settings.data, "header.cta_label", ""),
    ctaUrl: readSetting(settings.data, "header.cta_url", ""),
    secondaryLabel: readSetting(settings.data, "header.secondary_label", ""),
    secondaryUrl: readSetting(settings.data, "header.secondary_url", ""),
    searchPlaceholder: readSetting(settings.data, "header.search_placeholder", ""),
    bgColor: readSetting(settings.data, "header.bg_color", ""),
    textColor: readSetting(settings.data, "header.text_color", ""),
    accentColor: readSetting(settings.data, "header.accent_color", ""),
    accentTextColor: readSetting(settings.data, "header.accent_text_color", ""),
  };

  const [form, setForm] = useState<NavbarForm>(initial);

  useEffect(() => {
    if (settings.data) setForm(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync when settings reload
  }, [settings.data]);

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  async function saveAll() {
    const t = (v: string | undefined) => (v ?? "").trim();
    const pairs: Array<[string, unknown]> = [
      ["header.variant", form.variant],
      ["header.badge_text", t(form.badgeText)],
      ["header.cta_label", t(form.ctaLabel)],
      ["header.cta_url", t(form.ctaUrl)],
      ["header.secondary_label", t(form.secondaryLabel)],
      ["header.secondary_url", t(form.secondaryUrl)],
      ["header.search_placeholder", t(form.searchPlaceholder)],
      ["header.bg_color", t(form.bgColor)],
      ["header.text_color", t(form.textColor)],
      ["header.accent_color", t(form.accentColor)],
      ["header.accent_text_color", t(form.accentTextColor)],
    ];

    try {
      for (const [key, value] of pairs) {
        const entry = settings.data?.find((s) => s.key === key);
        const current = entry?.values.find((v) => v.scope === "global")?.value ?? entry?.default;
        if (JSON.stringify(current) === JSON.stringify(value)) continue;
        const version = entry?.values.find((v) => v.scope === "global")?.version;
        await saveSetting({
          key,
          body: {
            scope: "global",
            value,
            ...(version !== undefined ? { version } : {}),
          },
        }).unwrap();
      }
      notifySaved("Navbar layout and customizations saved");
    } catch (e) {
      notifyError(e);
    }
  }

  if (settings.isLoading) {
    return (
      <div className="space-y-4 rounded-lg border bg-card p-5">
        <Skeleton className="h-6 w-52" />
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  return (
    <Can permission="settings.write">
      <section className="space-y-5 rounded-lg border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <PaletteIcon className="size-4 text-muted-foreground" aria-hidden />
              Navbar Variant &amp; Customizations
            </h2>
            <p className="text-xs text-muted-foreground">
              Choose a storefront header layout and customize its colors, CTA buttons, or integrated search bar.
            </p>
          </div>
          <Button type="button" size="sm" disabled={!dirty || saveState.isLoading} onClick={saveAll}>
            <SaveIcon /> {saveState.isLoading ? "Saving…" : "Save navbar style"}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {HEADER_VARIANTS.map((v) => {
            const active = form.variant === v.value;
            return (
              <button
                key={v.value}
                type="button"
                onClick={() => setForm((f) => ({ ...f, variant: v.value }))}
                className={cn(
                  "flex flex-col justify-between gap-2.5 rounded-lg border p-3 text-left transition-all hover:border-foreground/40",
                  active ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-background",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{v.label}</span>
                  {active && (
                    <Badge variant="default" className="gap-1 text-[10px]">
                      <CheckIcon className="size-3" /> Selected
                    </Badge>
                  )}
                </div>
                <NavbarMiniPreview variant={v.value} form={form} />
                <p className="text-[11px] leading-snug text-muted-foreground">{v.description}</p>
              </button>
            );
          })}
        </div>

        <div className="space-y-4 border-t pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Colors</h3>
            {(form.bgColor || form.textColor || form.accentColor || form.accentTextColor) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setForm((f) => ({ ...f, bgColor: "", textColor: "", accentColor: "", accentTextColor: "" }))
                }
                className="h-7 px-2 text-xs"
              >
                Reset all colors
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <ColorField
              id="header-bg-color"
              label="Background color"
              value={form.bgColor}
              fallbackHex={
                form.variant === "dark-search"
                  ? "#3B281C"
                  : form.variant === "default"
                    ? "#FBF6EF"
                    : "#FFFFFF"
              }
              onChange={(next) => setForm((f) => ({ ...f, bgColor: next }))}
            />
            <ColorField
              id="header-text-color"
              label="Text &amp; link color"
              value={form.textColor}
              fallbackHex={
                form.variant === "dark-search"
                  ? "#F6E1CE"
                  : form.variant === "default"
                    ? "#2A2522"
                    : "#1F1A17"
              }
              onChange={(next) => setForm((f) => ({ ...f, textColor: next }))}
            />
            <ColorField
              id="header-accent-color"
              label="Accent / CTA color"
              value={form.accentColor}
              fallbackHex={form.variant === "dark-search" ? "#F6E1CE" : "#4D0F28"}
              onChange={(next) => setForm((f) => ({ ...f, accentColor: next }))}
            />
            <ColorField
              id="header-accent-text-color"
              label="Accent text color"
              value={form.accentTextColor}
              fallbackHex={form.variant === "dark-search" ? "#2A2522" : "#FFFFFF"}
              onChange={(next) => setForm((f) => ({ ...f, accentTextColor: next }))}
            />
          </div>
        </div>

        {form.variant === "saas-split" && (
          <div className="space-y-3 border-t pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              02 · SaaS Split Options
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="header-badge-text">Brand badge</Label>
                <Input
                  id="header-badge-text"
                  maxLength={30}
                  value={form.badgeText}
                  placeholder="v2.4"
                  onChange={(e) => setForm((f) => ({ ...f, badgeText: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="header-cta-label">Primary CTA label</Label>
                <Input
                  id="header-cta-label"
                  maxLength={50}
                  value={form.ctaLabel}
                  placeholder="Start Free Trial"
                  onChange={(e) => setForm((f) => ({ ...f, ctaLabel: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="header-cta-url">Primary CTA URL</Label>
                <Input
                  id="header-cta-url"
                  maxLength={300}
                  value={form.ctaUrl}
                  placeholder="/signup"
                  onChange={(e) => setForm((f) => ({ ...f, ctaUrl: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="header-sec-label">Secondary link label</Label>
                <Input
                  id="header-sec-label"
                  maxLength={50}
                  value={form.secondaryLabel}
                  placeholder="Store Admin"
                  onChange={(e) => setForm((f) => ({ ...f, secondaryLabel: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="header-sec-url">Secondary link URL</Label>
                <Input
                  id="header-sec-url"
                  maxLength={300}
                  value={form.secondaryUrl}
                  placeholder="/admin"
                  onChange={(e) => setForm((f) => ({ ...f, secondaryUrl: e.target.value }))}
                />
              </div>
            </div>
          </div>
        )}

        {form.variant === "dark-search" && (
          <div className="space-y-3 border-t pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              03 · Search Bar Options
            </h3>
            <div className="max-w-md space-y-1.5">
              <Label htmlFor="header-search-placeholder">Search placeholder</Label>
              <Input
                id="header-search-placeholder"
                maxLength={100}
                value={form.searchPlaceholder}
                placeholder="Search products, collections..."
                onChange={(e) => setForm((f) => ({ ...f, searchPlaceholder: e.target.value }))}
              />
            </div>
          </div>
        )}
      </section>
    </Can>
  );
}
