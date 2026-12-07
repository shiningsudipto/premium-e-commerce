import { Suspense, type ReactNode } from "react";
import { currentTenantMarket } from "@/src/lib/current-market";
import { homeContent } from "@/src/content";
import { SiteFooter } from "@/src/components/footer/site-footer";
import { AnnouncementBar, SiteHeader } from "@/src/components/header/site-header";
import { BagProvider } from "@/src/features/cart/bag-provider";
import { getStoreConfig } from "@/src/lib/store-data";

async function ShopChrome({ children }: { children: ReactNode }) {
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
    <BagProvider market={ref}>
      <AnnouncementBar messages={announcementMessages} />
      <SiteHeader market={ref} config={config} />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter market={ref} config={config} />
    </BagProvider>
  );
}

// Shop chrome: announcement, header and footer wrapped in <Suspense> for tenant-aware headers().
export default function ShopLayout({ children }: LayoutProps<"/[market]">) {
  return (
    <Suspense fallback={<main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>}>
      <ShopChrome>{children}</ShopChrome>
    </Suspense>
  );
}
