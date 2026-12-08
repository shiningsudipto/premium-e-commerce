import type { Metadata } from "next";
import { AboutView } from "@/src/features/platform/about-view";

export const metadata: Metadata = {
  title: "About Us — Voryntis",
  description:
    "Voryntis — The Future of Commerce Infrastructure. Launch an isolated storefront in 60 seconds with automated SSL, visual page building, and native payments.",
};

export default function AboutPage() {
  return <AboutView />;
}
