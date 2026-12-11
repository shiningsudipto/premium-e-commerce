import type { Metadata } from "next";
import { Suspense } from "react";
import { RenderBlocks } from "@/src/blocks/cms/render-blocks";
import { AboutView } from "@/src/features/platform/about-view";
import { currentMarket } from "@/src/lib/current-market";
import { getPage } from "@/src/lib/pages";

export const metadata: Metadata = {
  title: "About Us — Voryntis",
  description:
    "Voryntis — The Future of Commerce Infrastructure. Launch an isolated storefront in 60 seconds with automated SSL, visual page building, and native payments.",
};

export default function AboutPage() {
  return (
    <Suspense fallback={<AboutView />}>
      <AboutBody />
    </Suspense>
  );
}

async function AboutBody() {
  const market = await currentMarket();
  const cmsAbout = await getPage(market, "about-us");
  if (cmsAbout && cmsAbout.blocks.length > 0) {
    return <RenderBlocks blocks={cmsAbout.blocks} market={market} refs={cmsAbout} />;
  }
  return <AboutView />;
}
