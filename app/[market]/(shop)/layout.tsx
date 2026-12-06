import { market } from "next/root-params";
import { homeContent } from "@/src/content";
import { SiteFooter } from "@/src/components/footer/site-footer";
import { AnnouncementBar, SiteHeader } from "@/src/components/header/site-header";
import { BagProvider } from "@/src/features/cart/bag-provider";
import { env } from "@/src/lib/env";
import { parseMarketSegment } from "@/src/lib/market";
import { getStoreConfig } from "@/src/lib/store-data";

// Shop chrome: announcement, header and footer. Everything here is cached and prerendered;
// only the account and bag buttons in the header wait for the request.
export default async function ShopLayout({ children }: LayoutProps<"/[market]">) {
  const ref = parseMarketSegment(await market()) ?? parseMarketSegment(env.DEFAULT_MARKET)!;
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
