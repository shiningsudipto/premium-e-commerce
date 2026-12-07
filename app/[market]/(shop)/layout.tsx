import { Suspense } from "react";
import { currentMarket, currentTenantMarket } from "@/src/lib/current-market";
import { homeContent } from "@/src/content";
import { SiteFooter } from "@/src/components/footer/site-footer";
import { AnnouncementBar, SiteHeader } from "@/src/components/header/site-header";
import { BagProvider } from "@/src/features/cart/bag-provider";
import { getStoreConfig } from "@/src/lib/store-data";

async function ShopHeader() {
  const ref = await currentTenantMarket();
  const config = await getStoreConfig(ref);
  const announcementEnabled = config.announcement?.enabled ?? true;
  const customMessages = config.announcement?.messages ?? [];
  const announcementMessages = announcementEnabled
    ? customMessages.length > 0
      ? customMessages
      : homeContent(ref.locale).announcement
    : [];
  return (
    <>
      <AnnouncementBar messages={announcementMessages} />
      <SiteHeader market={ref} config={config} />
    </>
  );
}

async function ShopFooter() {
  const ref = await currentTenantMarket();
  const config = await getStoreConfig(ref);
  return <SiteFooter market={ref} config={config} />;
}

// Shop chrome: header and footer wrapped in <Suspense> for tenant-aware headers(); main children stay outside.
export default async function ShopLayout({ children }: LayoutProps<"/[market]">) {
  const ref = await currentMarket();
  return (
    <BagProvider market={ref}>
      <Suspense fallback={null}>
        <ShopHeader />
      </Suspense>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <Suspense fallback={null}>
        <ShopFooter />
      </Suspense>
    </BagProvider>
  );
}
