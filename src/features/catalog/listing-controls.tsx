"use client";

import { Dialog } from "@base-ui/react/dialog";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Dropdown, type DropdownTheme } from "react-customizable-dropdown";
import { Icon } from "../../components/storefront/icon";
import type { Sort } from "./listing-query";

// The two interactive pieces of a listing; everything else is server-rendered links.

const LISTING_DROPDOWN_THEME: DropdownTheme = {
  primaryColor: "var(--color-accent, #5a1e2e)",
  focusBorderColor: "var(--color-accent, #5a1e2e)",
  backgroundColor: "var(--color-surface, #ffffff)",
  textColor: "var(--color-foreground, #1f1a17)",
  hoverColor: "var(--color-surface-alt, #f6f1ea)",
  menuBackgroundColor: "var(--color-surface, #ffffff)",
  optionTextColor: "var(--color-foreground, #1f1a17)",
  selectedOptionBackgroundColor: "var(--color-accent, #5a1e2e)",
  selectedOptionTextColor: "#ffffff",
};

export function SortSelect({
  options,
  value,
  label,
}: {
  options: { value: Sort; label: string }[];
  value?: Sort;
  label: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const current = value ?? options[0]?.value ?? "featured";
  return (
    <div className="plp__toolbar-group" aria-label={label}>
      <span className="sr-only">{label}</span>
      <Dropdown
        options={options}
        value={current}
        disabled={pending}
        placeholder={label}
        theme={LISTING_DROPDOWN_THEME}
        className="min-w-[180px]"
        triggerClassName="cursor-pointer"
        optionClassName="cursor-pointer"
        onChange={(nextValue) => {
          const selected = typeof nextValue === "string" ? nextValue : "";
          const next = new URLSearchParams(params);
          if (selected && selected !== "featured") next.set("sort", selected);
          else next.delete("sort");
          next.delete("page");
          const qs = next.toString();
          start(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
        }}
      />
    </div>
  );
}

export function PageSizeSelect({
  options,
  value,
  defaultValue,
  label,
}: {
  options: { value: number; label: string }[];
  value?: number;
  defaultValue: number;
  label: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const current = value ?? defaultValue;
  const hasCurrent = options.some((o) => o.value === current);
  const resolvedOptions = hasCurrent
    ? options
    : [...options, { value: current, label: `${current} per page` }].sort((a, b) => a.value - b.value);

  return (
    <div className="plp__toolbar-group" aria-label={label}>
      <span className="sr-only">{label}</span>
      <Dropdown
        options={resolvedOptions}
        value={current}
        disabled={pending}
        placeholder={label}
        theme={LISTING_DROPDOWN_THEME}
        className="min-w-[155px]"
        triggerClassName="cursor-pointer"
        optionClassName="cursor-pointer"
        onChange={(nextValue) => {
          const next = new URLSearchParams(params);
          const selected = Number(nextValue);
          if (selected && selected !== defaultValue) next.set("pageSize", String(selected));
          else next.delete("pageSize");
          next.delete("page");
          const qs = next.toString();
          start(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
        }}
      />
    </div>
  );
}

// On phones the filter panel opens as a side sheet; its content is the same server-rendered panel.
export function FilterSheet({
  children,
  count,
  labels,
}: {
  children: ReactNode;
  count: number;
  labels: { open: string; title: string; close: string; done: string };
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="btn btn--secondary plp__filter-btn">
        {labels.open}
        {count > 0 && ` (${count})`}
      </Dialog.Trigger>
      <Dialog.Portal>
        <div className="panel panel--left">
          <Dialog.Backdrop className="panel__scrim" />
          <Dialog.Popup className="panel__body" aria-label={labels.title}>
            <div className="panel__head">
              <span className="panel__title">{labels.title}</span>
              <Dialog.Close className="icon-btn" aria-label={labels.close}>
                <Icon name="close" />
              </Dialog.Close>
            </div>
            {/* following a filter link navigates and the sheet closes with the page change */}
            <div className="panel__scroll" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
              {children}
            </div>
            <div className="panel__foot">
              <Dialog.Close className="btn btn--primary btn--block">{labels.done}</Dialog.Close>
            </div>
          </Dialog.Popup>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
