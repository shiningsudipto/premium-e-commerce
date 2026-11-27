// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CustomerLogos } from "./customer-logos";
import { DEFAULT_PARTNER_MARKS } from "./partner-marks";

afterEach(() => {
  cleanup();
});

describe("CustomerLogos component", () => {
  it("renders the centered kicker line naming social-proof intent", () => {
    render(
      <CustomerLogos kicker="Trusted by modern teams worldwide" />
    );
    expect(screen.getByText("Trusted by modern teams worldwide")).toBeDefined();
  });

  it("renders the optional sub-line directly beneath the kicker", () => {
    render(
      <CustomerLogos
        kicker="Trusted by modern teams worldwide"
        subline="From boutique ateliers to high-volume multi-channel brands"
      />
    );
    expect(screen.getByText("Trusted by modern teams worldwide")).toBeDefined();
    expect(screen.getByText("From boutique ateliers to high-volume multi-channel brands")).toBeDefined();
  });

  it("renders exactly six partner marks in the row", () => {
    render(<CustomerLogos />);
    const list = screen.getByRole("list", { name: /partner and customer logos/i });
    expect(list).toBeDefined();

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(6);

    // Verify all 6 default names are present for screen-readers
    DEFAULT_PARTNER_MARKS.forEach((mark) => {
      expect(screen.getByText(mark.name)).toBeDefined();
    });
  });

  it("supports custom partner marks and optional links", () => {
    const customMarks = [
      { id: "brand-1", name: "Alpha Atelier", href: "https://example.com/alpha" },
      { id: "brand-2", name: "Beta Workshop" },
    ];
    render(<CustomerLogos logos={customMarks} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);

    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("https://example.com/alpha");
    expect(screen.getByText("Alpha Atelier")).toBeDefined();
    expect(screen.getByText("Beta Workshop")).toBeDefined();
  });
});
