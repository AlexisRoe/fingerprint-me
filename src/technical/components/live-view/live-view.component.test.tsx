import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LiveView } from "@/technical/components/live-view/live-view.component";
import { renderWithProviders } from "@/test/render.utils";

describe("LiveView", () => {
  it("says that the content is the visitor's own reading", () => {
    renderWithProviders(<LiveView ready>content</LiveView>);

    expect(screen.getByText("Your reading, just now")).toBeInTheDocument();
    expect(screen.getByText("content")).toBeInTheDocument();
  });

  it("holds the content back until the browser has been read", () => {
    renderWithProviders(<LiveView ready={false}>content</LiveView>);

    expect(screen.queryByText("content")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });
});
