"use client";

import { useId, type ReactNode } from "react";
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { Dropdown, type DropdownItem } from "../../components/dropdown";
import { SchemaField, type CustomFieldProps } from "../../components/json-schema-form/schema-field";
import type { JsonSchema } from "../../components/json-schema-form/schema";
import { useGetV1AdminProductTypesQuery } from "../../store/api.generated";
import { BlockPreviewButton } from "./block-previews";
import {
  CategoryPicker,
  CollectionPicker,
  Picker,
  ProductPicker,
  withMissing,
  type PickerProps,
} from "./product-grid-fields";

// The Carousel block's content: title and subtitle, the motion (arrows and swipe, or slides that
// move with the page scroll), and what it shows (image slides, or product cards from a category,
// collection, product type or a hand-picked list). Each style choice has an eye button that
// shows a screenshot of it on the storefront.

type Motion = "swipe" | "scroll";
type Content = "slides" | "products";
type Source = "category" | "collection" | "product_type" | "products";

const MOTIONS: { value: Motion; label: string; hint: string; art: ReactNode }[] = [
  {
    value: "swipe",
    label: "Swipe",
    hint: "Arrow buttons; swipe on phones, drag with the mouse.",
    art: <MotionArt arrows />,
  },
  {
    value: "scroll",
    label: "On scroll",
    hint: "Stays in place and slides as the shopper scrolls down, like the home page story.",
    art: <MotionArt />,
  },
];

const CONTENTS: { value: Content; label: string; hint: string }[] = [
  { value: "slides", label: "Image slides", hint: "Image, heading, text and link per slide." },
  { value: "products", label: "Products", hint: "Product cards from a category, collection or type." },
];

const SOURCES: DropdownItem<Source>[] = [
  { value: "category", label: "Category", description: "The first products in a category" },
  { value: "collection", label: "Collection", description: "The first products in a collection" },
  { value: "product_type", label: "Product type", description: "Products of one type, e.g. Wallets" },
  { value: "products", label: "Hand-picked products", description: "Products you choose, in your order" },
];

const LIMITS = [4, 6, 8, 10, 12, 16, 20, 24];
const MAX_PRODUCTS = 24;

type Props = {
  schema: JsonSchema;
  props: Record<string, unknown>;
  errors: Record<string, string>;
  readOnly: boolean;
  onChange: (props: Record<string, unknown>) => void;
  // the inspector's custom controls (media picker for slide images)
  renderField: (field: CustomFieldProps) => ReactNode;
};

export function CarouselFields({ schema, props, errors, readOnly, onChange, renderField }: Props) {
  const id = useId();
  const update = (patch: Record<string, unknown>) => onChange({ ...props, ...patch });
  const motion: Motion = props.motion === "scroll" ? "scroll" : "swipe";
  const content: Content = props.content === "products" ? "products" : "slides";
  const source: Source = SOURCES.some((s) => s.value === props.source) ? (props.source as Source) : "category";
  const ref = typeof props.ref === "string" ? props.ref : "";
  const limit = typeof props.limit === "number" ? props.limit : 8;
  const sub = (key: string) => schema.properties?.[key];

  const textField = (key: "title" | "subtitle", label: string, description?: string) =>
    sub(key) && (
      <SchemaField
        schema={sub(key)!}
        value={props[key]}
        label={`${label} (optional)`}
        description={description}
        path={key}
        errors={errors}
        disabled={readOnly}
        onChange={(v) => update({ [key]: v === "" ? undefined : v })}
      />
    );

  return (
    <div className="space-y-5">
      {textField("title", "Title")}
      {textField("subtitle", "Subtitle", "A short line under the title.")}

      <ChoiceCards
        legend="Motion"
        value={motion}
        disabled={readOnly}
        options={MOTIONS}
        onChange={(v) => update({ motion: v })}
        preview={(v) => `${v}-${content}`}
      />

      <ChoiceCards
        legend="Shows"
        value={content}
        disabled={readOnly}
        options={CONTENTS}
        onChange={(v) => update({ content: v })}
        preview={(v) => `${motion}-${v}`}
      />

      {content === "slides" && sub("slides") && (
        <SchemaField
          schema={sub("slides")!}
          value={props.slides}
          label="Slides"
          path="slides"
          errors={errors}
          disabled={readOnly}
          renderField={renderField}
          onChange={(v) => update({ slides: v })}
        />
      )}

      {content === "products" && (
        <>
          <Field data-invalid={errors.source ? true : undefined}>
            <FieldLabel htmlFor={`${id}-source`}>Products from</FieldLabel>
            <div id={`${id}-source`}>
              <Dropdown
                aria-label="Products from"
                items={SOURCES}
                value={source}
                disabled={readOnly}
                // a handle means something else for another source, so it's cleared
                onChange={(next) => next !== source && update({ source: next, ref: undefined })}
                className="sm:max-w-xs"
              />
            </div>
            <FieldError>{errors.source}</FieldError>
          </Field>
          {source === "category" && (
            <CategoryPicker value={ref} error={errors.ref} disabled={readOnly} onChange={(v) => update({ ref: v })} />
          )}
          {source === "collection" && (
            <CollectionPicker value={ref} error={errors.ref} disabled={readOnly} onChange={(v) => update({ ref: v })} />
          )}
          {source === "product_type" && (
            <ProductTypePicker value={ref} error={errors.ref} disabled={readOnly} onChange={(v) => update({ ref: v })} />
          )}
          {source === "products" ? (
            <ProductPicker
              value={Array.isArray(props.productIds) ? (props.productIds as string[]) : []}
              max={MAX_PRODUCTS}
              cap={MAX_PRODUCTS}
              error={errors.productIds}
              disabled={readOnly}
              onChange={(v) => update({ productIds: v, limit: Math.min(MAX_PRODUCTS, Math.max(2, v.length)) })}
            />
          ) : (
            <Field>
              <FieldLabel htmlFor={`${id}-limit`}>How many products</FieldLabel>
              <div id={`${id}-limit`} className="sm:max-w-[10rem]">
                <Dropdown
                  aria-label="How many products"
                  items={LIMITS.map((n) => ({ value: String(n), label: String(n) }))}
                  value={String(limit)}
                  disabled={readOnly}
                  onChange={(v) => update({ limit: Number(v) })}
                />
              </div>
              <FieldDescription>
                {motion === "scroll"
                  ? "4 show at once on large screens; the rest slide in as the shopper scrolls."
                  : "4 show at once on large screens, 2 on phones; the rest are a swipe away."}
              </FieldDescription>
            </Field>
          )}
        </>
      )}

      {motion === "swipe" && sub("autoplaySeconds") && (
        <SchemaField
          schema={sub("autoplaySeconds")!}
          value={props.autoplaySeconds}
          label="Autoplay seconds"
          description="Moves to the next slide every few seconds; 0 turns it off. Pauses while the shopper hovers or uses it."
          path="autoplaySeconds"
          errors={errors}
          disabled={readOnly}
          onChange={(v) => update({ autoplaySeconds: v })}
        />
      )}
      {errors[""] && <FieldError>{errors[""]}</FieldError>}
    </div>
  );
}

function ProductTypePicker({ value, error, disabled, onChange }: PickerProps) {
  const types = useGetV1AdminProductTypesQuery({});
  const items = types.data
    ?.map((t) => ({ value: t.handle, label: t.name, description: t.handle }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return (
    <Picker
      label="Product type"
      hint="The first live products of this type show."
      items={withMissing(items, value)}
      loading={!types.data}
      empty={types.data?.length === 0 ? "No product types exist yet. Choose Category or Collection instead." : undefined}
      value={value}
      error={error}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

// Radio-style cards with a small drawing, each with an eye button for the storefront screenshot.
function ChoiceCards<V extends string>({
  legend,
  value,
  options,
  disabled,
  onChange,
  preview,
}: {
  legend: string;
  value: V;
  options: { value: V; label: string; hint: string; art?: ReactNode }[];
  disabled: boolean;
  onChange: (value: V) => void;
  // which screenshot each option's eye button opens
  preview: (value: V) => string;
}) {
  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      <div role="radiogroup" aria-label={legend} className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <div key={o.value} className="relative">
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => onChange(o.value)}
                className={cn(
                  "flex h-full w-full items-start gap-3 rounded-md border p-3 pr-9 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                  selected && "border-primary bg-accent/60 ring-1 ring-primary",
                )}
              >
                {o.art && <span className="mt-0.5 shrink-0 text-primary">{o.art}</span>}
                <span>
                  <span className="block font-medium">{o.label}</span>
                  <span className="block text-xs text-muted-foreground">{o.hint}</span>
                </span>
              </button>
              <BlockPreviewButton
                type="carousel"
                label="Carousel"
                initial={preview(o.value)}
                className="absolute top-2 right-2"
              />
            </div>
          );
        })}
      </div>
    </FieldSet>
  );
}

// Tiny drawings of the two motions: cards with arrows, or cards with a downward scroll cue.
function MotionArt({ arrows = false }: { arrows?: boolean }) {
  return (
    <svg width="44" height="30" viewBox="0 0 44 30" fill="none" aria-hidden className="block">
      <rect x="6" y="4" width="14" height="18" rx="2" fill="currentColor" opacity="0.25" />
      <rect x="22" y="4" width="14" height="18" rx="2" fill="currentColor" opacity="0.45" />
      <rect x="38" y="4" width="6" height="18" rx="2" fill="currentColor" opacity="0.15" />
      {arrows ? (
        <path
          d="M15 25 L13 27 L15 29 M29 25 L31 27 L29 29"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path d="M22 24.5 v4 M20 26.8 L22 28.8 L24 26.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}
