import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { RenderBlocks } from "@/src/blocks/cms/render-blocks";
import { Breadcrumbs } from "@/src/components/storefront/breadcrumbs";
import { ListingSkeleton } from "@/src/features/catalog/listing-skeleton";
import { PAGE_SIZE_OPTIONS, parseListing, toApiQuery } from "@/src/features/catalog/listing-query";
import { ProductListing } from "@/src/features/catalog/product-listing";
import { listProducts } from "@/src/lib/catalog";
import { currentMarket, currentTenantMarket } from "@/src/lib/current-market";
import { href } from "@/src/lib/links";
import { getPage } from "@/src/lib/pages";

const PAGE_SIZE = 9;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("listing");
  return { title: t("allProducts") };
}

// Every product, with the same filters as a category.
export default async function AllProductsPage({ searchParams }: PageProps<"/[market]/products">) {
  const market = await currentMarket();
  const [t, cmsProducts] = await Promise.all([getTranslations("listing"), getPage(market, "products")]);
  const hasCustomHeader = !!(cmsProducts && cmsProducts.blocks.length > 0);
  return (
    <>
      {hasCustomHeader && <RenderBlocks blocks={cmsProducts.blocks} market={market} refs={cmsProducts} />}
      <div className="pt-container">
        <header className="page-head">
          <Breadcrumbs items={[{ label: t("home"), href: href(market) }, { label: t("allProducts") }]} />
          {!hasCustomHeader && <h1 className="h2">{t("allProducts")}</h1>}
        </header>
        <Suspense fallback={<ListingSkeleton />}>
          <AllProducts searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function AllProducts({ searchParams }: { searchParams: PageProps<"/[market]/products">["searchParams"] }) {
  const market = await currentTenantMarket();
  const state = parseListing(await searchParams);
  const listing = await listProducts(market, toApiQuery(state, {}, PAGE_SIZE));
  return (
    <ProductListing
      market={market}
      listing={listing}
      state={state}
      basePath={href(market, "/products")}
      defaultPageSize={PAGE_SIZE}
      pageSizeOptions={PAGE_SIZE_OPTIONS}
    />
  );
}
