"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo } from "react";
import { ImageIcon, LayoutGridIcon, PlusIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  PRODUCT_CARD_STYLES,
  isProductCardStyle,
  type ProductCardLabels,
  type ProductCardStyle,
} from "../../../blocks/product-shelf/product-card-styles";
import { ProductCardStylePreviewDialog } from "./product-card-style-picker";
import {
  useGetV1AdminCategoriesQuery,
  useGetV1AdminProductsQuery,
  useGetV1AdminSettingsQuery,
  usePutV1AdminSettingsKeyMutation,
  type GetV1AdminProductsApiArg,
  type GetV1AdminProductsApiResponse,
} from "../../store/api.generated";
import { notifyError, notifySaved } from "../../lib/notify";
import { Can } from "../../components/can";
import { PageHeader } from "../../components/console-shell";
import { DataTable } from "../../components/data-table/data-table";
import { useCursorPages } from "../../components/data-table/use-cursor-pages";
import { useTableFilters, type FilterDef } from "../../components/data-table/use-table-filters";
import { formatDateTime } from "../../lib/format";
import { PUBLISH_LABEL, publishState, type PublishState } from "./product-form";

type ProductRow = GetV1AdminProductsApiResponse["items"][number];

const PAGE_SIZE = 25;

export const STATE_BADGE: Record<PublishState, "default" | "secondary" | "outline" | "destructive"> = {
  active: "default",
  scheduled: "secondary",
  draft: "outline",
  archived: "destructive",
};

const columns: ColumnDef<ProductRow>[] = [
  {
    header: "Product",
    cell: ({ row: { original: p } }) => (
      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 hover:underline">
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- media URLs come from any storage host
          <img src={p.image.url} alt={p.image.alt ?? ""} className="size-9 rounded-md border object-cover" />
        ) : (
          <span className="grid size-9 place-items-center rounded-md border bg-muted text-muted-foreground">
            <ImageIcon className="size-4" aria-hidden />
          </span>
        )}
        <span className="space-y-0.5">
          <span className="block font-medium">{p.title}</span>
          <span className="block font-mono text-[11px] text-muted-foreground">{p.handle}</span>
        </span>
      </Link>
    ),
  },
  {
    header: "Status",
    cell: ({ row: { original: p } }) => {
      const state = publishState(p);
      return (
        <Badge
          variant={STATE_BADGE[state]}
          title={state === "scheduled" ? `Goes live ${formatDateTime(p.publishAt)}` : undefined}
        >
          {PUBLISH_LABEL[state]}
        </Badge>
      );
    },
  },
  { header: "Vendor", cell: ({ row: { original: p } }) => <span className="text-xs">{p.vendor ?? "—"}</span> },
  {
    header: "Variants",
    cell: ({ row: { original: p } }) => <span className="text-xs tabular-nums">{p.variantCount}</span>,
  },
  {
    header: "Updated",
    cell: ({ row: { original: p } }) => (
      <span className="text-xs whitespace-nowrap text-muted-foreground">{formatDateTime(p.updatedAt)}</span>
    ),
  },
];

// Product list (spec §6.2): search by title or SKU, filter by status, vendor and category.
export function ProductsScreen() {
  const categories = useGetV1AdminCategoriesQuery({});
  const settings = useGetV1AdminSettingsQuery({});
  const [saveSetting, saveState] = usePutV1AdminSettingsKeyMutation();
  const cardStyleSetting = settings.data?.find((s) => s.key === "catalog.product_card_style");
  const globalCardStyleValue = cardStyleSetting?.values.find((v) => v.scope === "global")?.value ?? cardStyleSetting?.default;
  const activeCardStyle: ProductCardStyle = isProductCardStyle(globalCardStyleValue) ? globalCardStyleValue : "default";
  const activeCardStyleLabel = PRODUCT_CARD_STYLES.find((s) => s.value === activeCardStyle)?.label ?? "Default";
  const readGlobalString = (key: string) => {
    const entry = settings.data?.find((s) => s.key === key);
    const val = entry?.values.find((v) => v.scope === "global")?.value ?? entry?.default;
    return typeof val === "string" ? val : "";
  };
  const cardLabels: ProductCardLabels = useMemo(
    () => ({
      add: readGlobalString("catalog.card_add_label"),
      details: readGlobalString("catalog.card_details_label"),
      shopNow: readGlobalString("catalog.card_shop_label"),
      quickView: readGlobalString("catalog.card_quick_view_label"),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- derived from settings.data
    [settings.data],
  );

  async function onSaveCardLabels(next: ProductCardLabels) {
    const entries: Array<[string, string]> = [
      ["catalog.card_add_label", next.add.trim()],
      ["catalog.card_details_label", next.details.trim()],
      ["catalog.card_shop_label", next.shopNow.trim()],
      ["catalog.card_quick_view_label", next.quickView.trim()],
    ];
    try {
      for (const [key, value] of entries) {
        const entry = settings.data?.find((s) => s.key === key);
        const current = entry?.values.find((v) => v.scope === "global")?.value ?? entry?.default ?? "";
        if (current === value) continue;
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
      notifySaved("Product card button labels updated");
    } catch (e) {
      notifyError(e);
    }
  }

  async function onChangeCardStyle(next: string | null) {
    if (!isProductCardStyle(next) || next === activeCardStyle) return;
    try {
      const globalVersion = cardStyleSetting?.values.find((v) => v.scope === "global")?.version;
      await saveSetting({
        key: "catalog.product_card_style",
        body: {
          scope: "global",
          value: next,
          ...(globalVersion !== undefined ? { version: globalVersion } : {}),
        },
      }).unwrap();
      const label = PRODUCT_CARD_STYLES.find((s) => s.value === next)?.label ?? next;
      notifySaved(`Storefront /products card style set to ${label}`);
    } catch (e) {
      notifyError(e);
    }
  }
  const filterDefs = useMemo<FilterDef[]>(
    () => [
      { key: "q", label: "Search", type: "text", placeholder: "Title or SKU" },
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { value: "ACTIVE", label: "Active" },
          { value: "DRAFT", label: "Draft" },
          { value: "ARCHIVED", label: "Archived" },
        ],
      },
      { key: "vendor", label: "Vendor", type: "text" },
      {
        key: "categoryId",
        label: "Category",
        type: "select",
        options: (categories.data ?? []).map((c) => ({ value: c.id, label: c.name })),
      },
    ],
    [categories.data],
  );
  const filters = useTableFilters(filterDefs);
  const pages = useCursorPages(filters.key);
  const products = useGetV1AdminProductsQuery({
    ...(filters.values as Partial<GetV1AdminProductsApiArg>),
    limit: PAGE_SIZE,
    ...(pages.cursor ? { cursor: pages.cursor } : {}),
  });

  return (
    <>
      <PageHeader
        title="Products"
        description="Everything in the catalog. Products start as drafts; publishing makes them visible on the storefront."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Can permission="settings.write">
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:inline-flex">
                  <LayoutGridIcon className="size-3.5" aria-hidden />
                  <span>/products card style</span>
                </span>
                <Select
                  value={activeCardStyle}
                  onValueChange={onChangeCardStyle}
                  disabled={settings.isLoading || saveState.isLoading}
                >
                  <SelectTrigger size="sm" className="w-[210px]" aria-label="Default /products card style">
                    <SelectValue>{activeCardStyleLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {PRODUCT_CARD_STYLES.map((style) => (
                      <SelectItem key={style.value} value={style.value}>
                        <div className="flex flex-col">
                          <span>{style.label}</span>
                          <span className="text-[11px] text-muted-foreground">{style.description}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <ProductCardStylePreviewDialog
                  value={activeCardStyle}
                  labels={cardLabels}
                  disabled={settings.isLoading || saveState.isLoading}
                  onSelect={onChangeCardStyle}
                  onSaveLabels={onSaveCardLabels}
                />
              </div>
            </Can>
            <Can permission="products.write">
              <Link href="/admin/products/new" className={buttonVariants({ size: "sm" })}>
                <PlusIcon /> New product
              </Link>
            </Can>
          </div>
        }
      />
      <DataTable
        tableKey="products"
        columns={columns}
        data={products.data?.items}
        loading={products.isFetching}
        error={products.error}
        getRowId={(p) => p.id}
        filters={filterDefs}
        emptyMessage="No products match these filters."
        pagination={{
          page: pages.page,
          hasNext: !!products.data?.nextCursor,
          hasPrevious: pages.hasPrevious,
          onNext: () => pages.next(products.data?.nextCursor),
          onPrevious: pages.previous,
        }}
      />
    </>
  );
}
