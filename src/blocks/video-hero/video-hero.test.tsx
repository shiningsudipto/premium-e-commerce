// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { VideoHero } from "./video-hero";
import { VideoHeroNav } from "./video-hero-nav";

afterEach(() => {
  cleanup();
});

describe("VideoHero component", () => {
  it("renders a full-viewport hero section with autoplaying, looping, muted video", () => {
    const { container } = render(
      <VideoHero
        videoSrc="https://example.com/craft.mp4"
        posterSrc="https://example.com/poster.jpg"
      />
    );

    const section = container.querySelector("[data-block='video_hero']");
    expect(section).toBeDefined();
    expect(section?.className).toContain("min-h-[100dvh]");

    const video = container.querySelector("video");
    expect(video).toBeDefined();
    expect(video?.hasAttribute("autoplay")).toBe(true);
    expect(video?.hasAttribute("loop")).toBe(true);
    expect(video?.hasAttribute("playsinline")).toBe(true);
    expect(video?.muted).toBe(true);
  });

  it("renders the top navigation bar overlay above video and dimming layer", () => {
    render(
      <VideoHero
        brandName="MAISON LUXE"
        navLinks={[
          { label: "Bags", href: "/categories/bags" },
          { label: "Atelier", href: "/pages/craft" },
        ]}
      />
    );

    const brandLink = screen.getByRole("link", { name: "MAISON LUXE" });
    expect(brandLink).toBeDefined();

    const bagsLink = screen.getByRole("link", { name: "Bags" });
    expect(bagsLink).toBeDefined();
  });

  it("renders bottom overlay with heading, paragraph, and baseline CTA buttons", () => {
    render(
      <VideoHero
        heading="Handcrafted Luxury Leather"
        subheading="Built for generations of travel."
        primaryCtaLabel="Shop Now"
        primaryCtaHref="/products"
        secondaryCtaLabel="Our Heritage"
        secondaryCtaHref="/heritage"
      />
    );

    const heading = screen.getByRole("heading", { level: 1, name: "Handcrafted Luxury Leather" });
    expect(heading).toBeDefined();

    const paragraph = screen.getByText("Built for generations of travel.");
    expect(paragraph).toBeDefined();

    const primaryBtn = screen.getByRole("link", { name: "Shop Now" });
    expect(primaryBtn.getAttribute("href")).toBe("/products");

    const secondaryBtn = screen.getByRole("link", { name: "Our Heritage" });
    expect(secondaryBtn.getAttribute("href")).toBe("/heritage");
  });

  it("supports centered alignment mode", () => {
    const { container } = render(
      <VideoHero
        heading="Centered Statement"
        align="center"
      />
    );

    const bottomOverlay = container.querySelector("[data-overlay='bottom-content'] > div > div");
    expect(bottomOverlay?.className).toContain("items-center");
    expect(bottomOverlay?.className).toContain("text-center");
  });
});

describe("VideoHeroNav mobile drawer", () => {
  it("opens mobile menu overlay and closes on close button or Escape key", () => {
    render(<VideoHeroNav storeName="ATELIER TEST" />);

    const openBtn = screen.getByRole("button", { name: "Open mobile menu" });
    expect(openBtn).toBeDefined();

    // Open mobile menu
    fireEvent.click(openBtn);
    const dialog = screen.getByRole("dialog", { name: "Mobile navigation" });
    expect(dialog).toBeDefined();

    // Close on button
    const closeBtn = screen.getByRole("button", { name: "Close mobile menu" });
    fireEvent.click(closeBtn);
    expect(screen.queryByRole("dialog")).toBeNull();

    // Open again and close on Escape key
    fireEvent.click(openBtn);
    expect(screen.getByRole("dialog")).toBeDefined();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
