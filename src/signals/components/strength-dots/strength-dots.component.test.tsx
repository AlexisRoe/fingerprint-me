import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StrengthDots } from "@/signals/components/strength-dots/strength-dots.component";

describe("StrengthDots", () => {
  it.each([0, 1, 3, 5] as const)("fills %i of 5 dots and says so in words", (value) => {
    const { container } = render(
      <StrengthDots value={value} tone="accent" label={`Identifies: ${value} of 5`} />,
    );

    expect(screen.getByRole("img", { name: `Identifies: ${value} of 5` })).toBeInTheDocument();
    expect(container.querySelectorAll(".fpm-strength-dots__dot")).toHaveLength(5);
    expect(container.querySelectorAll(".fpm-strength-dots__dot--accent")).toHaveLength(value);
  });

  it("uses the teal tone for stability", () => {
    const { container } = render(<StrengthDots value={2} tone="teal" label="Stable: 2 of 5" />);

    expect(container.querySelectorAll(".fpm-strength-dots__dot--teal")).toHaveLength(2);
  });
});
