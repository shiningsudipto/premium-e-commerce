"use client";

import { useId } from "react";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Dropdown, type DropdownItem } from "../../components/dropdown";
import { SchemaField } from "../../components/json-schema-form/schema-field";
import type { JsonSchema } from "../../components/json-schema-form/schema";
import {
  useGetV1AdminCategoriesQuery,
  useGetV1AdminCollectionsQuery,
  useGetV1AdminProductsQuery,
} from "../../store/api.generated";

// The Product grid block's content: title and subtitle, where the products come from (a
// category or collection picked from a list, or hand-picked products), and the layout as
// columns × rows, which sets how many products show.

type Source = "collection" | "category" | "products";
type ProductCardStyle = "default" | "editorial" | "framed" | "merchandising" | "quick_select" | "tinted_pill" | "overlay";

const CARD_STYLES: DropdownItem<ProductCardStyle>[] = [
  { value: "default", label: "Default", description: "Storefront standard card with second-angle hover" },
  { value: "editorial", label: "01 · Classic Editorial", description: "White card, 4:3 image, price & Add to Bag footer" },
  { value: "framed", label: "02 · Atelier Framed", description: "Padded frame, inline price, full-width Add to Bag" },
  { value: "merchandising", label: "03 · Merchandising + Swatches", description: "Top-left badge, swatches, Details + Add to Bag" },
  { value: "quick_select", label: "04 · Quick-Action", description: "Swatches & full-width outlined Add to Bag" },
  { value: "tinted_pill", label: "05 · Tinted Surface + Pill", description: "Warm #F2ECE4 card, centered text, pill CTA" },
  { value: "overlay", label: "06 · Editorial Overlay", description: "Full-bleed image, dark gradient, white overlay CTA" },
];

const SOURCES: DropdownItem<Source>[] = [
  { value: "collection", label: "Collection", description: "The first products in a collection" },
  { value: "category", label: "Category", description: "The first products in a category" },
  { value: "products", label: "Hand-picked products", description: "Products you choose, in your order" },
];

const COLUMNS = [2, 3, 4, 5, 6];
const ROWS = [1, 2, 3, 4, 5, 6, 7, 8];
const MAX_PRODUCTS = 48;

const STATUS_NOTE: Record<string, string> = { DRAFT: "Draft: not on the storefront yet" };

type Props = {
  schema: JsonSchema;
  props: Record<string, unknown>;
  errors: Record<string, string>;
  readOnly: boolean;
  onChange: (props: Record<string, unknown>) => void;
};

export function ProductGridFields({ schema, props, errors, readOnly, onChange }: Props) {
  const id = useId();
  const update = (patch: Record<string, unknown>) => onChange({ ...props, ...patch });
  const source: Source = props.source === "category" || props.source === "products" ? props.source : "collection";
  const cardStyle: ProductCardStyle =
    typeof props.cardStyle === "string" && CARD_STYLES.some((c) => c.value === props.cardStyle)
      ? (props.cardStyle as ProductCardStyle)
      : "default";
  const ref = typeof props.ref === "string" ? props.ref : "";
  // older blocks only have a limit: show it as rows of 4 until someone changes the layout
  const columns = typeof props.columns === "number" ? props.columns : 4;
  const rows =
    typeof props.rows === "number"
      ? props.rows
      : Math.min(8, Math.max(1, Math.ceil((typeof props.limit === "number" ? props.limit : 8) / columns)));
  const count = Math.min(MAX_PRODUCTS, columns * rows);
  // columns and rows are saved together, with the matching limit for anything still reading it
  const setLayout = (c: number, r: number) => update({ columns: c, rows: r, limit: Math.min(MAX_PRODUCTS, c * r) });

  const text = (key: "title" | "subtitle") => {
    const sub = schema.properties?.[key];
    if (!sub) return null;
    return (
      <SchemaField
        schema={sub}
        value={props[key]}
        label={`${key === "title" ? "Title" : "Subtitle"} (optional)`}
        description={key === "subtitle" ? "A short line under the title." : undefined}
        path={key}
        errors={errors}
        disabled={readOnly}
        onChange={(v) => update({ [key]: v === "" ? undefined : v })}
      />
    );
  };

  return (
    <div className="space-y-4">
      {text("title")}
      {text("subtitle")}

      <Field data-invalid={errors.source ? true : undefined}>
        <FieldLabel htmlFor={`${id}-source`}>Products from</FieldLabel>
        <div id={`${id}-source`}>
          <Dropdown
            aria-label="Products from"
            items={SOURCES}
            value={source}
            disabled={readOnly}
            // a handle means something else for the other source, so it's cleared
            onChange={(next) => next !== source && update({ source: next, ref: undefined })}
            className="sm:max-w-xs"
          />
        </div>
        <FieldError>{errors.source}</FieldError>
      </Field>

      <Field>
        <FieldLabel htmlFor={`${id}-card-style`}>Card style</FieldLabel>
        <div id={`${id}-card-style`}>
          <Dropdown
            aria-label="Card style"
            items={CARD_STYLES}
            value={cardStyle}
            disabled={readOnly}
            onChange={(next) => update({ cardStyle: next })}
            className="sm:max-w-xs"
          />
        </div>
      </Field>

      {source === "category" && (
        <CategoryPicker value={ref} error={errors.ref} disabled={readOnly} onChange={(v) => update({ ref: v })} />
      )}
      {source === "collection" && (
        <CollectionPicker value={ref} error={errors.ref} disabled={readOnly} onChange={(v) => update({ ref: v })} />
      )}
      {source === "products" && (
        <ProductPicker
          value={Array.isArray(props.productIds) ? (props.productIds as string[]) : []}
          max={count}
          error={errors.productIds}
          disabled={readOnly}
          onChange={(v) => update({ productIds: v })}
        />
      )}

      <FieldSet>
        <FieldLegend variant="label">Layout</FieldLegend>
        <div className="grid gap-3 sm:grid-cols-2 sm:max-w-md">
          <Field>
            <FieldLabel htmlFor={`${id}-cols`}>Products per row</FieldLabel>
            <div id={`${id}-cols`}>
              <Dropdown
                aria-label="Products per row"
                items={COLUMNS.map((c) => ({ value: String(c), label: String(c) }))}
                value={String(columns)}
                disabled={readOnly}
                onChange={(v) => setLayout(Number(v), rows)}
              />
            </div>
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-rows`}>Rows</FieldLabel>
            <div id={`${id}-rows`}>
              <Dropdown
                aria-label="Rows"
                items={ROWS.map((r) => ({ value: String(r), label: String(r) }))}
                value={String(rows)}
                disabled={readOnly}
                onChange={(v) => setLayout(columns, Number(v))}
              />
            </div>
          </Field>
        </div>
        <GridPreview columns={columns} rows={rows} />
        <FieldDescription>
          Shows up to <strong>{count}</strong> products: {columns} per row on large screens
          {columns > 3 ? ", 3 on tablets" : ""} and 2 on phones.
        </FieldDescription>
        <FieldError>{errors.columns ?? errors.rows ?? errors.limit}</FieldError>
      </FieldSet>
    </div>
  );
}

// A small picture of the grid, so the numbers are easy to read at a glance.
function GridPreview({ columns, rows }: { columns: number; rows: number }) {
  return (
    <div
      aria-hidden
      className="grid w-40 gap-1 rounded-md border bg-muted/40 p-1.5"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: columns * rows }, (_, i) => (
        <span key={i} className="aspect-3/4 rounded-[3px] bg-primary/25" />
      ))}
    </div>
  );
}

export function withMissing(items: DropdownItem[] | undefined, value: string): DropdownItem[] {
  if (!items) return [];
  // a saved handle that's no longer in the list (deleted or renamed)
  return value && !items.some((i) => i.value === value)
    ? [...items, { value, label: value, description: "Not found: choose another" }]
    : items;
}

export function CategoryPicker({ value, error, disabled, onChange }: PickerProps) {
  const categories = useGetV1AdminCategoriesQuery({});
  const byId = new Map(categories.data?.map((c) => [c.id, c]));
  const items = categories.data
    ?.map((c) => {
      const parent = c.parentId ? byId.get(c.parentId) : undefined;
      return { value: c.handle, label: c.name, description: parent ? `In ${parent.name}` : `/categories/${c.handle}` };
    })
    .sort((a, b) => a.label.localeCompare(b.label));
  return (
    <Picker
      label="Category"
      hint="The first products in this category show, as they're listed on its page."
      items={withMissing(items, value)}
      loading={!categories.data}
      empty={categories.data?.length === 0 ? "No categories yet. Create one under Products → Categories." : undefined}
      value={value}
      error={error}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

export function CollectionPicker({ value, error, disabled, onChange }: PickerProps) {
  const collections = useGetV1AdminCollectionsQuery({});
  const items = collections.data
    ?.map((c) => ({ value: c.handle, label: c.title, description: `/collections/${c.handle}` }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return (
    <Picker
      label="Collection"
      hint="Its products show in the collection's order."
      items={withMissing(items, value)}
      loading={!collections.data}
      empty={collections.data?.length === 0 ? "No collections yet." : undefined}
      value={value}
      error={error}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

export type PickerProps = { value: string; error?: string; disabled: boolean; onChange: (value: string | undefined) => void };

export function Picker({
  label,
  hint,
  items,
  loading,
  empty,
  value,
  error,
  disabled,
  onChange,
}: PickerProps & { label: string; hint: string; items: DropdownItem[]; loading: boolean; empty?: string }) {
  const id = useId();
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div id={id}>
        <Dropdown
          aria-label={label}
          searchable
          clearable
          onClear={() => onChange(undefined)}
          placeholder={loading ? "Loading…" : `Choose a ${label.toLowerCase()}`}
          loading={loading}
          items={items}
          value={value || null}
          disabled={disabled}
          onChange={onChange}
          menuClassName="ui-dropdown__menu--tall"
        />
      </div>
      <FieldDescription>{empty ?? hint}</FieldDescription>
      <FieldError>{error}</FieldError>
    </Field>
  );
}

export function ProductPicker({
  value,
  max,
  cap = MAX_PRODUCTS,
  error,
  disabled,
  onChange,
}: {
  value: string[];
  max: number;
  // the most the block can hold at all
  cap?: number;
  error?: string;
  disabled: boolean;
  onChange: (value: string[]) => void;
}) {
  const id = useId();
  const products = useGetV1AdminProductsQuery({ limit: 100 });
  const all = products.data?.items ?? [];
  const byId = new Map(all.map((p) => [p.id, p]));
  const options = all
    .filter((p) => p.status !== "ARCHIVED" && !value.includes(p.id))
    .sort((a, b) => Number(b.status === "ACTIVE") - Number(a.status === "ACTIVE") || a.title.localeCompare(b.title))
    .map((p) => ({ value: p.id, label: p.title, description: STATUS_NOTE[p.status] }));
  const full = value.length >= cap;
  const move = (from: number, to: number) => {
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    onChange(next);
  };
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>Products</FieldLabel>
      {value.length > 0 && (
        <ol className="divide-y rounded-md border">
          {value.map((pid, i) => {
            const p = byId.get(pid);
            return (
              <li key={pid} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                <span className="w-5 text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                <span className={i >= max ? "flex-1 text-muted-foreground line-through" : "flex-1"}>
                  {p ? p.title : products.data ? `${pid} (not found)` : "…"}
                  {p && p.status !== "ACTIVE" && (
                    <span className="ml-2 text-xs text-muted-foreground">({p.status.toLowerCase()})</span>
                  )}
                </span>
                {!disabled && (
                  <>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      aria-label={`Move ${p?.title ?? pid} up`}
                      disabled={i === 0}
                      onClick={() => move(i, i - 1)}
                    >
                      ↑
                    </Button>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      aria-label={`Remove ${p?.title ?? pid}`}
                      onClick={() => onChange(value.filter((v) => v !== pid))}
                    >
                      <XIcon />
                    </Button>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {!disabled && !full && (
        <div id={id}>
          <Dropdown
            // a fresh picker after each add, so it closes and resets
            key={value.length}
            aria-label="Add a product"
            searchable
            placeholder={products.data ? "Add a product…" : "Loading…"}
            loading={!products.data}
            items={options}
            value={null}
            onChange={(pid) => onChange([...value, pid])}
            menuClassName="ui-dropdown__menu--tall"
          />
        </div>
      )}
      <FieldDescription>
        Shown in this order. Products that aren&apos;t live are skipped on the storefront.
        {value.length > max && ` Only the first ${max} fit the layout below; the rest are crossed out.`}
      </FieldDescription>
      <FieldError>{error}</FieldError>
    </Field>
  );
}
