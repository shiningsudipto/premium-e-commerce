// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BeforeAfterSlider } from "./before-after-slider";
import { BeforeAfterBlock } from "./before-after-block";

afterEach(() => {
  cleanup();
});

describe("BeforeAfterSlider component", () => {
  it("renders before and after layers and badges", () => {
    render(<BeforeAfterSlider beforeLabel="CUSTOM BEFORE" afterLabel="CUSTOM AFTER" />);
    expect(screen.getByText("CUSTOM BEFORE")).toBeDefined();
    expect(screen.getByText("CUSTOM AFTER")).toBeDefined();
  });

  it("renders an accessible slider handle with ARIA attributes", () => {
    render(<BeforeAfterSlider initialSplit={50} ariaLabel="Compare views" />);
    const slider = screen.getByRole("slider", { name: "Compare views" });
    expect(slider).toBeDefined();
    expect(slider.getAttribute("aria-valuenow")).toBe("50");
    expect(slider.getAttribute("aria-valuemin")).toBe("0");
    expect(slider.getAttribute("aria-valuemax")).toBe("100");
    expect(slider.getAttribute("tabindex")).toBe("0");
  });

  it("respects data-start attribute for initial split", () => {
    const { container } = render(<BeforeAfterSlider data-start={35} />);
    const frame = container.querySelector("[data-start='35']");
    expect(frame).toBeDefined();
    const slider = screen.getByRole("slider");
    expect(slider.getAttribute("aria-valuenow")).toBe("35");
  });

  it("nudges divider by 2% on ArrowLeft and ArrowRight keyboard navigation", () => {
    const onSplitChange = vi.fn();
    render(<BeforeAfterSlider initialSplit={50} onSplitChange={onSplitChange} />);
    const slider = screen.getByRole("slider");

    // Arrow Left: 50 -> 48
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider.getAttribute("aria-valuenow")).toBe("48");
    expect(onSplitChange).toHaveBeenCalledWith(48);

    // Arrow Right: 48 -> 50
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider.getAttribute("aria-valuenow")).toBe("50");
    expect(onSplitChange).toHaveBeenCalledWith(50);
  });

  it("supports Home, End, PageUp, and PageDown keys", () => {
    render(<BeforeAfterSlider initialSplit={50} />);
    const slider = screen.getByRole("slider");

    // Home: 0
    fireEvent.keyDown(slider, { key: "Home" });
    expect(slider.getAttribute("aria-valuenow")).toBe("0");

    // End: 100
    fireEvent.keyDown(slider, { key: "End" });
    expect(slider.getAttribute("aria-valuenow")).toBe("100");

    // PageDown: 100 -> 90
    fireEvent.keyDown(slider, { key: "PageDown" });
    expect(slider.getAttribute("aria-valuenow")).toBe("90");

    // PageUp: 90 -> 100
    fireEvent.keyDown(slider, { key: "PageUp" });
    expect(slider.getAttribute("aria-valuenow")).toBe("100");
  });

  it("renders caption when provided", () => {
    render(<BeforeAfterSlider caption="COLOR GRADE · DUSK → NIGHT" />);
    expect(screen.getByText("COLOR GRADE · DUSK → NIGHT")).toBeDefined();
  });
});

describe("BeforeAfterBlock showcase", () => {
  it("renders prompt library headline, description and spec badges", () => {
    render(<BeforeAfterBlock />);
    expect(screen.getByText(/Show the/)).toBeDefined();
    expect(screen.getByText("difference.")).toBeDefined();
    expect(screen.getByText("2px")).toBeDefined();
    expect(screen.getByText("clean divider")).toBeDefined();
    expect(screen.getByText("0 deps")).toBeDefined();
    expect(screen.getByText("A11y")).toBeDefined();
    expect(screen.getByText("Drag to compare")).toBeDefined();
    expect(screen.getByText("Buy Now")).toBeDefined();
  });

  it("supports custom secondary action label and link", () => {
    render(<BeforeAfterBlock secondaryCtaLabel="Copy the prompt" secondaryCtaHref="/products" />);
    const link = screen.getByRole("link", { name: "Copy the prompt" });
    expect(link).toBeDefined();
    expect(link.getAttribute("href")).toBe("/products");
  });
});
