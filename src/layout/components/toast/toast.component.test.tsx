import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Toast } from "@/layout/components/toast/toast.component";

describe("Toast", () => {
  it("announces its message in a status region", () => {
    render(<Toast message="Report copied" />);

    expect(screen.getByRole("status")).toHaveTextContent("Report copied");
  });

  it("keeps the empty status region in the page so later messages are announced", () => {
    render(<Toast message={null} />);

    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
