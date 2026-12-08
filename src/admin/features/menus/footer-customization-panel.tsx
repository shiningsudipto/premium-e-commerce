"use client";

import { useEffect, useState } from "react";
import { CheckIcon, PaletteIcon, SaveIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  FOOTER_VARIANTS,
  isFooterVariant,
  type FooterVariant,
} from "../../../components/footer/footer-variants";
import { Can } from "../../components/can";
import { notifyError, notifySaved } from "../../lib/notify";
import {
  useGetV1AdminSettingsQuery,
  usePutV1AdminSettingsKeyMutation,
  type GetV1AdminSettingsApiResponse,
} from "../../store/api.generated";

type FooterForm = {
  variant: FooterVariant;
  brandBlurb: string;
  brandTagline: string;
  address: string;
  newsletterEnabled: boolean;
  newsletterHeading: string;
  newsletterDescription: string;
  ctaEyebrow: string;
  ctaHeading: string;
  ctaPrimaryLabel: string;
  ctaPrimaryUrl: string;
  ctaSecondaryLabel: string;
  ctaSecondaryUrl: string;
  showWatermark: boolean;
  watermarkText: string;
  statusText: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  accentTextColor: string;
};

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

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

function readSetting<T>(list: GetV1AdminSettingsApiResponse | undefined, key: string, fallback: T): T {
  const entry = list?.find((s) => s.key === key);
  const val = entry?.values.find((v) => v.scope === "global")?.value ?? entry?.default;
  return (val === undefined || val === null ? fallback : val) as T;
}

function VariantMiniPreview({ variant, form }: { variant: FooterVariant; form: FooterForm }) {
  const blurb = (form.brandBlurb ?? "").trim() || "Turnkey digital commerce infrastructure for modern brands.";
  const nlHeading = (form.newsletterHeading ?? "").trim() || "RELEASE NOTES";
  const nlDesc = (form.newsletterDescription ?? "").trim() || "Monthly product updates and commerce guides.";
  const ctaEyebrow =
    (form.ctaEyebrow ?? "").trim() || (variant === "accent-cta" ? "START YOUR 14-DAY FREE TRIAL" : "VORYNTIS");
  const ctaHeading =
    (form.ctaHeading ?? "").trim() ||
    (variant === "accent-cta"
      ? "Ready to launch your flagship storefront?"
      : "Built for quiet luxury brands & modern storefronts.");
  const primaryLabel =
    (form.ctaPrimaryLabel ?? "").trim() || (variant === "accent-cta" ? "Create Storefront" : "Explore Catalog");
  const secondaryLabel = (form.ctaSecondaryLabel ?? "").trim() || "View Live Demo";
  const watermark = (form.watermarkText ?? "").trim() || "VORYNTIS";
  const statusText = (form.statusText ?? "").trim() || "All storefront & SSL systems operational";
  const bg = (form.bgColor ?? "").trim();
  const fg = (form.textColor ?? "").trim();
  const ac = (form.accentColor ?? "").trim();
  const acFg = (form.accentTextColor ?? "").trim();
  const rootStyle = {
    ...(bg ? { backgroundColor: bg } : {}),
    ...(fg ? { color: fg } : {}),
  };
  const fgStyle = fg ? { color: fg } : undefined;
  const mutedStyle = fg ? { color: fg, opacity: 0.78 } : undefined;
  const headingStyle = fg ? { color: fg, opacity: 0.9 } : undefined;
  const accentStyle = {
    ...(ac ? { backgroundColor: ac } : {}),
    ...(acFg ? { color: acFg } : {}),
  };

  if (variant === "dark-editorial") {
    return (
      <div
        style={rootStyle}
        className="overflow-hidden rounded-md border border-[#B89C82]/40 bg-[#3B281C] p-3 text-[#F6E1CE]"
      >
        <div className="grid grid-cols-12 gap-2.5">
          <div className="col-span-4 space-y-1.5">
            <div style={fgStyle} className="font-serif text-xs font-semibold text-[#F6E1CE]">
              Voryntis
            </div>
            <p style={mutedStyle} className="line-clamp-2 text-[9px] leading-snug text-[#D6C0AA]">
              {blurb}
            </p>
            <div style={fgStyle} className="flex gap-1 pt-0.5 font-mono text-[8px]">
              <span className="rounded border border-[#B89C82]/50 bg-[#533A2A] px-1.5 py-0.5">EN / বাংলা</span>
              <span className="rounded border border-[#B89C82]/50 bg-[#533A2A] px-1.5 py-0.5">BDT</span>
            </div>
          </div>
          <div style={fgStyle} className="col-span-4 grid grid-cols-2 gap-2 text-[9px]">
            <div className="space-y-1">
              <div style={headingStyle} className="text-[8px] font-semibold tracking-wider text-[#D6C0AA] uppercase">
                Shop
              </div>
              <div>Bags</div>
              <div>Wallets</div>
              <div>Travel</div>
            </div>
            <div className="space-y-1">
              <div style={headingStyle} className="text-[8px] font-semibold tracking-wider text-[#D6C0AA] uppercase">
                Company
              </div>
              <div>About Us</div>
              <div>Journal</div>
              <div>Contact</div>
            </div>
          </div>
          <div className="col-span-4 space-y-1.5">
            <div style={headingStyle} className="text-[8px] font-semibold tracking-wider text-[#D6C0AA] uppercase">
              {nlHeading}
            </div>
            <p style={mutedStyle} className="line-clamp-2 text-[9px] leading-snug text-[#D6C0AA]">
              {nlDesc}
            </p>
            <div className="flex gap-1">
              <span className="flex-1 truncate rounded border border-[#B89C82]/60 bg-[#533A2A] px-1.5 py-1 text-[8px] text-[#D6C0AA]">
                you@brand.com
              </span>
              <span
                style={accentStyle}
                className="rounded bg-[#F6E1CE] px-2 py-1 text-[8px] font-semibold text-[#2A2522]"
              >
                Join
              </span>
            </div>
          </div>
        </div>
        <div
          style={mutedStyle}
          className="mt-2.5 flex items-center justify-between border-t border-[#B89C82]/30 pt-1.5 text-[8px] text-[#D6C0AA]"
        >
          <span>© 2026 Voryntis. All rights reserved.</span>
          <div className="flex gap-1 font-mono">
            <span className="rounded border border-[#B89C82]/40 bg-[#533A2A] px-1 py-0.5">bKash</span>
            <span className="rounded border border-[#B89C82]/40 bg-[#533A2A] px-1 py-0.5">Nagad</span>
            <span className="rounded border border-[#B89C82]/40 bg-[#533A2A] px-1 py-0.5">Cards</span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "oxblood-signature") {
    return (
      <div style={rootStyle} className="overflow-hidden rounded-md bg-[#4D0F28] p-3 text-white">
        <div className="grid grid-cols-12 gap-2.5">
          <div className="col-span-6 space-y-1.5">
            <div style={headingStyle} className="text-[8px] font-semibold tracking-widest text-[#FFECEF] uppercase">
              {ctaEyebrow}
            </div>
            <div style={fgStyle} className="line-clamp-2 font-serif text-[11px] leading-snug font-semibold text-white">
              {ctaHeading}
            </div>
            <span
              style={accentStyle}
              className="inline-block rounded bg-[#F6E1CE] px-2 py-1 text-[8px] font-semibold text-[#2A2522]"
            >
              {primaryLabel}
            </span>
          </div>
          <div style={fgStyle} className="col-span-6 grid grid-cols-2 gap-2 text-[9px]">
            <div className="space-y-1">
              <div style={headingStyle} className="text-[8px] font-semibold tracking-wider text-[#FFECEF]/80 uppercase">
                Storefront
              </div>
              <div>Collections</div>
              <div>Journal</div>
              <div>About Us</div>
            </div>
            <div className="space-y-1">
              <div style={headingStyle} className="text-[8px] font-semibold tracking-wider text-[#FFECEF]/80 uppercase">
                Support
              </div>
              <div>Shipping</div>
              <div>Returns</div>
              <div className="font-mono text-[8px]">hello@voryntis</div>
            </div>
          </div>
        </div>
        {form.showWatermark && (
          <div className="mt-2 truncate font-serif text-lg leading-none font-bold tracking-tight text-white/15 select-none">
            {watermark}
          </div>
        )}
        <div
          style={mutedStyle}
          className="mt-1.5 flex items-center justify-between border-t border-white/15 pt-1.5 text-[8px] text-[#FFECEF]/85"
        >
          <span>© 2026 Voryntis. All rights reserved.</span>
          <span className="font-mono">EN / বাংলা</span>
        </div>
      </div>
    );
  }

  if (variant === "accent-cta") {
    return (
      <div style={rootStyle} className="overflow-hidden rounded-md border border-[#E6DFD5] bg-white text-[#1F1A17]">
        <div
          style={accentStyle}
          className="flex items-center justify-between gap-2 bg-[#006E65] px-3 py-2 text-[#FBF6EF]"
        >
          <div className="min-w-0">
            <div
              style={acFg ? { color: acFg, opacity: 0.85 } : undefined}
              className="truncate text-[7px] font-semibold tracking-widest text-[#F6E1CE] uppercase"
            >
              {ctaEyebrow}
            </div>
            <div style={acFg ? { color: acFg } : undefined} className="truncate font-serif text-[10px] font-semibold text-white">
              {ctaHeading}
            </div>
          </div>
          <div className="flex shrink-0 gap-1 text-[8px] font-semibold">
            <span className="rounded bg-[#FAF7F2] px-1.5 py-1 text-[#1F1A17]">{primaryLabel}</span>
            {secondaryLabel && (
              <span
                style={acFg ? { color: acFg, borderColor: acFg } : undefined}
                className="rounded border border-[#FBF6EF]/40 px-1.5 py-1 text-[#FBF6EF]"
              >
                {secondaryLabel}
              </span>
            )}
          </div>
        </div>
        <div style={mutedStyle} className="grid grid-cols-4 gap-2 p-2.5 text-[8px] text-[#6B625C]">
          <div className="space-y-0.5">
            <div style={headingStyle} className="font-semibold tracking-wider text-[#4D0F28] uppercase">
              Shop
            </div>
            <div>Bags</div>
            <div>Wallets</div>
          </div>
          <div className="space-y-0.5">
            <div style={headingStyle} className="font-semibold tracking-wider text-[#4D0F28] uppercase">
              Help
            </div>
            <div>Shipping</div>
            <div>Returns</div>
          </div>
          <div className="space-y-0.5">
            <div style={headingStyle} className="font-semibold tracking-wider text-[#4D0F28] uppercase">
              Company
            </div>
            <div>About Us</div>
            <div>Journal</div>
          </div>
          <div className="space-y-0.5">
            <div style={headingStyle} className="font-semibold tracking-wider text-[#4D0F28] uppercase">
              Legal
            </div>
            <div>Privacy</div>
            <div>Terms</div>
          </div>
        </div>
        <div
          style={mutedStyle}
          className="flex items-center justify-between border-t border-[#E6DFD5] px-3 py-1.5 text-[8px] text-[#6B625C]"
        >
          <span className="inline-flex items-center gap-1 truncate">
            <span
              style={ac ? { backgroundColor: ac } : undefined}
              className="size-1.5 shrink-0 rounded-full bg-[#006E65]"
            />
            {statusText}
          </span>
          <span className="font-mono">EN · BDT</span>
        </div>
      </div>
    );
  }

  return (
    <div style={rootStyle} className="overflow-hidden rounded-md bg-[#2A2522] p-3 text-[#F6E1CE]">
      <div className="grid grid-cols-12 gap-2.5">
        <div className="col-span-4 space-y-1">
          <div style={fgStyle} className="font-serif text-xs font-semibold text-[#F6E1CE]">
            Voryntis
          </div>
          <p style={mutedStyle} className="line-clamp-2 text-[9px] leading-snug text-[#D6C0AA]">
            {blurb}
          </p>
        </div>
        <div style={mutedStyle} className="col-span-8 grid grid-cols-4 gap-1.5 text-[8px] text-[#D6C0AA]">
          <div className="space-y-0.5">
            <div style={headingStyle} className="font-semibold text-[#F6E1CE]">
              Shop
            </div>
            <div>Bags</div>
            <div>Wallets</div>
          </div>
          <div className="space-y-0.5">
            <div style={headingStyle} className="font-semibold text-[#F6E1CE]">
              Help
            </div>
            <div>Shipping</div>
            <div>Returns</div>
          </div>
          <div className="space-y-0.5">
            <div style={headingStyle} className="font-semibold text-[#F6E1CE]">
              Company
            </div>
            <div>About Us</div>
            <div>Journal</div>
          </div>
          <div className="space-y-0.5">
            <div style={headingStyle} className="font-semibold text-[#F6E1CE]">
              Legal
            </div>
            <div>Privacy</div>
            <div>Terms</div>
          </div>
        </div>
      </div>
      <div
        style={mutedStyle}
        className="mt-2.5 flex items-center justify-between border-t border-white/15 pt-1.5 text-[8px] text-[#D6C0AA]"
      >
        <div className="flex gap-1 font-mono">
          <span className="rounded bg-white/10 px-1 py-0.5">bKash</span>
          <span className="rounded bg-white/10 px-1 py-0.5">Nagad</span>
          <span className="rounded bg-white/10 px-1 py-0.5">Cards</span>
        </div>
        <span>© 2026 Voryntis</span>
      </div>
    </div>
  );
}

export function FooterCustomizationPanel() {
  const settings = useGetV1AdminSettingsQuery({});
  const [saveSetting, saveState] = usePutV1AdminSettingsKeyMutation();

  const initial: FooterForm = {
    variant: isFooterVariant(readSetting(settings.data, "footer.variant", "default"))
      ? (readSetting(settings.data, "footer.variant", "default") as FooterVariant)
      : "default",
    brandBlurb: readSetting(settings.data, "footer.brand_blurb", ""),
    brandTagline: readSetting(settings.data, "footer.brand_tagline", ""),
    address: readSetting(settings.data, "footer.address", ""),
    newsletterEnabled: readSetting(settings.data, "footer.newsletter_enabled", true),
    newsletterHeading: readSetting(settings.data, "footer.newsletter_heading", ""),
    newsletterDescription: readSetting(settings.data, "footer.newsletter_description", ""),
    ctaEyebrow: readSetting(settings.data, "footer.cta_eyebrow", ""),
    ctaHeading: readSetting(settings.data, "footer.cta_heading", ""),
    ctaPrimaryLabel: readSetting(settings.data, "footer.cta_primary_label", ""),
    ctaPrimaryUrl: readSetting(settings.data, "footer.cta_primary_url", ""),
    ctaSecondaryLabel: readSetting(settings.data, "footer.cta_secondary_label", ""),
    ctaSecondaryUrl: readSetting(settings.data, "footer.cta_secondary_url", ""),
    showWatermark: readSetting(settings.data, "footer.show_watermark", true),
    watermarkText: readSetting(settings.data, "footer.watermark_text", ""),
    statusText: readSetting(settings.data, "footer.status_text", ""),
    bgColor: readSetting(settings.data, "footer.bg_color", ""),
    textColor: readSetting(settings.data, "footer.text_color", ""),
    accentColor: readSetting(settings.data, "footer.accent_color", ""),
    accentTextColor: readSetting(settings.data, "footer.accent_text_color", ""),
  };

  const [form, setForm] = useState<FooterForm>(initial);

  useEffect(() => {
    if (settings.data) {
      setForm(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync when settings reload
  }, [settings.data]);

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  async function saveAll() {
    const t = (v: string | undefined) => (v ?? "").trim();
    const pairs: Array<[string, unknown]> = [
      ["footer.variant", form.variant],
      ["footer.brand_blurb", t(form.brandBlurb)],
      ["footer.brand_tagline", t(form.brandTagline)],
      ["footer.address", t(form.address)],
      ["footer.newsletter_enabled", form.newsletterEnabled],
      ["footer.newsletter_heading", t(form.newsletterHeading)],
      ["footer.newsletter_description", t(form.newsletterDescription)],
      ["footer.cta_eyebrow", t(form.ctaEyebrow)],
      ["footer.cta_heading", t(form.ctaHeading)],
      ["footer.cta_primary_label", t(form.ctaPrimaryLabel)],
      ["footer.cta_primary_url", t(form.ctaPrimaryUrl)],
      ["footer.cta_secondary_label", t(form.ctaSecondaryLabel)],
      ["footer.cta_secondary_url", t(form.ctaSecondaryUrl)],
      ["footer.show_watermark", form.showWatermark],
      ["footer.watermark_text", t(form.watermarkText)],
      ["footer.status_text", t(form.statusText)],
      ["footer.bg_color", t(form.bgColor)],
      ["footer.text_color", t(form.textColor)],
      ["footer.accent_color", t(form.accentColor)],
      ["footer.accent_text_color", t(form.accentTextColor)],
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
      notifySaved("Footer layout and customizations saved");
    } catch (e) {
      notifyError(e);
    }
  }

  if (settings.isLoading) {
    return (
      <div className="space-y-4 rounded-lg border bg-card p-5">
        <Skeleton className="h-6 w-52" />
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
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
              Footer Variant &amp; Customizations
            </h2>
            <p className="text-xs text-muted-foreground">
              Choose a footer layout from the design kit and customize its copy, CTA banner, newsletter, and watermark.
            </p>
          </div>
          <Button type="button" size="sm" disabled={!dirty || saveState.isLoading} onClick={saveAll}>
            <SaveIcon /> {saveState.isLoading ? "Saving…" : "Save footer style"}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {FOOTER_VARIANTS.map((v) => {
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
                <VariantMiniPreview variant={v.value} form={form} />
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
              id="footer-bg-color"
              label="Background color"
              value={form.bgColor}
              fallbackHex={
                form.variant === "dark-editorial"
                  ? "#3B281C"
                  : form.variant === "oxblood-signature"
                    ? "#4D0F28"
                    : form.variant === "accent-cta"
                      ? "#FFFFFF"
                      : "#2A2522"
              }
              onChange={(next) => setForm((f) => ({ ...f, bgColor: next }))}
            />
            <ColorField
              id="footer-text-color"
              label="Text &amp; link color"
              value={form.textColor}
              fallbackHex={
                form.variant === "oxblood-signature"
                  ? "#FFFFFF"
                  : form.variant === "accent-cta"
                    ? "#1F1A17"
                    : "#F6E1CE"
              }
              onChange={(next) => setForm((f) => ({ ...f, textColor: next }))}
            />
            <ColorField
              id="footer-accent-color"
              label="Accent / CTA color"
              value={form.accentColor}
              fallbackHex={form.variant === "accent-cta" ? "#006E65" : "#F6E1CE"}
              onChange={(next) => setForm((f) => ({ ...f, accentColor: next }))}
            />
            <ColorField
              id="footer-accent-text-color"
              label="Accent text color"
              value={form.accentTextColor}
              fallbackHex={form.variant === "accent-cta" ? "#FBF6EF" : "#2A2522"}
              onChange={(next) => setForm((f) => ({ ...f, accentTextColor: next }))}
            />
          </div>
        </div>

        <div className="space-y-4 border-t pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Brand &amp; Contact</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="footer-blurb">Brand blurb</Label>
              <Textarea
                id="footer-blurb"
                rows={2}
                maxLength={500}
                value={form.brandBlurb}
                placeholder="Short description shown under the footer logo"
                onChange={(e) => setForm((f) => ({ ...f, brandBlurb: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="footer-address">Address / contact details</Label>
              <Textarea
                id="footer-address"
                rows={2}
                maxLength={400}
                value={form.address}
                placeholder="e.g. House 14, Road 6, Banani, Dhaka"
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              />
            </div>
          </div>
          <div className="max-w-md space-y-1.5">
            <Label htmlFor="footer-tagline">Copyright tagline</Label>
            <Input
              id="footer-tagline"
              maxLength={200}
              value={form.brandTagline}
              placeholder="e.g. Built for modern commerce"
              onChange={(e) => setForm((f) => ({ ...f, brandTagline: e.target.value }))}
            />
          </div>
        </div>

        {form.variant === "dark-editorial" && (
          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                01 · Newsletter Section
              </h3>
              <label className="flex items-center gap-2 text-xs font-medium">
                <Checkbox
                  checked={form.newsletterEnabled}
                  onCheckedChange={(checked) => setForm((f) => ({ ...f, newsletterEnabled: Boolean(checked) }))}
                />
                Show newsletter signup
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="footer-nl-heading">Newsletter heading</Label>
                <Input
                  id="footer-nl-heading"
                  maxLength={120}
                  value={form.newsletterHeading}
                  placeholder="RELEASE NOTES"
                  onChange={(e) => setForm((f) => ({ ...f, newsletterHeading: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="footer-nl-desc">Newsletter description</Label>
                <Input
                  id="footer-nl-desc"
                  maxLength={300}
                  value={form.newsletterDescription}
                  placeholder="Monthly product updates, storefront drops, and seasonal lookbooks."
                  onChange={(e) => setForm((f) => ({ ...f, newsletterDescription: e.target.value }))}
                />
              </div>
            </div>
          </div>
        )}

        {(form.variant === "oxblood-signature" || form.variant === "accent-cta") && (
          <div className="space-y-3 border-t pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              CTA Banner &amp; Signature Options
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="footer-cta-eyebrow">CTA eyebrow</Label>
                <Input
                  id="footer-cta-eyebrow"
                  maxLength={120}
                  value={form.ctaEyebrow}
                  placeholder={form.variant === "accent-cta" ? "CURATED COMMERCE" : "STORE NAME"}
                  onChange={(e) => setForm((f) => ({ ...f, ctaEyebrow: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="footer-cta-heading">CTA headline</Label>
                <Input
                  id="footer-cta-heading"
                  maxLength={200}
                  value={form.ctaHeading}
                  placeholder="Ready to explore the latest collection?"
                  onChange={(e) => setForm((f) => ({ ...f, ctaHeading: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="footer-cta-p-label">Primary button label</Label>
                <Input
                  id="footer-cta-p-label"
                  maxLength={60}
                  value={form.ctaPrimaryLabel}
                  placeholder="Shop All Products"
                  onChange={(e) => setForm((f) => ({ ...f, ctaPrimaryLabel: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="footer-cta-p-url">Primary button URL</Label>
                <Input
                  id="footer-cta-p-url"
                  maxLength={300}
                  value={form.ctaPrimaryUrl}
                  placeholder="/products"
                  onChange={(e) => setForm((f) => ({ ...f, ctaPrimaryUrl: e.target.value }))}
                />
              </div>
            </div>

            {form.variant === "accent-cta" && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="footer-cta-s-label">Secondary button label</Label>
                  <Input
                    id="footer-cta-s-label"
                    maxLength={60}
                    value={form.ctaSecondaryLabel}
                    placeholder="About Us"
                    onChange={(e) => setForm((f) => ({ ...f, ctaSecondaryLabel: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="footer-cta-s-url">Secondary button URL</Label>
                  <Input
                    id="footer-cta-s-url"
                    maxLength={300}
                    value={form.ctaSecondaryUrl}
                    placeholder="/about"
                    onChange={(e) => setForm((f) => ({ ...f, ctaSecondaryUrl: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="footer-status-text">Bottom status bar text</Label>
                  <Input
                    id="footer-status-text"
                    maxLength={160}
                    value={form.statusText}
                    placeholder="All storefront & SSL systems operational"
                    onChange={(e) => setForm((f) => ({ ...f, statusText: e.target.value }))}
                  />
                </div>
              </div>
            )}

            {form.variant === "oxblood-signature" && (
              <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-2">
                <label className="flex items-center gap-2 pb-2 text-xs font-medium">
                  <Checkbox
                    checked={form.showWatermark}
                    onCheckedChange={(checked) => setForm((f) => ({ ...f, showWatermark: Boolean(checked) }))}
                  />
                  Show oversized brand watermark
                </label>
                <div className="space-y-1.5">
                  <Label htmlFor="footer-watermark-text">Custom watermark text</Label>
                  <Input
                    id="footer-watermark-text"
                    maxLength={80}
                    value={form.watermarkText}
                    placeholder="Leave empty for store name"
                    onChange={(e) => setForm((f) => ({ ...f, watermarkText: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </Can>
  );
}
