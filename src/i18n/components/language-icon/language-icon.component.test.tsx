import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LanguageIcon } from "@/i18n/components/language-icon/language-icon.component";

describe("LanguageIcon", () => {
  it("draws a decorative flag outline hidden from assistive technology", () => {
    const { container } = render(<LanguageIcon />);
    const svg = container.querySelector("svg");

    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(svg).toHaveClass("fpm-language-icon");
  });

  it("takes its colour from the surrounding text, so it is white on the dark header", () => {
    const { container } = render(<LanguageIcon />);

    expect(container.querySelector("svg")).toHaveAttribute("stroke", "currentColor");
    expect(container.querySelector("svg")).toHaveAttribute("fill", "none");
  });
});
