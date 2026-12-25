import { render, screen } from "@testing-library/react";
import { LinkIcon } from "minerva-ui-lib/icons";
import { describe, expect, it } from "vitest";
import { IconTile } from "@/shared/components/icon-tile/icon-tile.component";

describe("IconTile", () => {
  it("shows its icon as decoration that screen readers skip", () => {
    const { container } = render(
      <IconTile>
        <LinkIcon label="A link" />
      </IconTile>,
    );

    expect(container.querySelector("svg")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
