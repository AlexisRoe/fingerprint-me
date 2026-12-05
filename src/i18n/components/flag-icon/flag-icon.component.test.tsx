import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FlagIcon } from "@/i18n/components/flag-icon/flag-icon.component";

describe("FlagIcon", () => {
  it.each(["gb", "de", "es"] as const)("draws the %s flag as decorative artwork", (flag) => {
    const { container } = render(<FlagIcon flag={flag} />);
    const svg = container.querySelector("svg");

    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveClass("fpm-flag-icon");
  });

  it("draws Germany in black, red and gold", () => {
    const { container } = render(<FlagIcon flag="de" />);
    const fills = [...container.querySelectorAll("rect")].map((rect) => rect.getAttribute("fill"));

    expect(fills).toEqual(["#000000", "#dd0000", "#ffce00"]);
  });

  it("gives each Union Jack its own clip path so two flags on a page do not clash", () => {
    const { container } = render(
      <>
        <FlagIcon flag="gb" />
        <FlagIcon flag="gb" />
      </>,
    );
    const ids = [...container.querySelectorAll("clipPath")].map((clip) => clip.id);

    expect(new Set(ids).size).toBe(2);
  });

  it("adds the class passed by the parent", () => {
    const { container } = render(<FlagIcon flag="es" className="fpm-test" />);

    expect(container.querySelector("svg")).toHaveClass("fpm-flag-icon", "fpm-test");
  });
});
