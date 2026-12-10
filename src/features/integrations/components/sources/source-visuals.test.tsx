import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SourceMark } from "./source-visuals";

describe("SourceMark", () => {
  // Vendor logos are drawn for light backgrounds; dark mode gives them a plate.
  it("puts a vendor logo on a light plate in dark mode", () => {
    const { container } = render(
      <SourceMark
        source={{ id: "attio", name: "Attio", domain: "attio.com" }}
      />
    );
    const tile = container.firstElementChild;
    expect(container.querySelector("img")).toBeTruthy();
    expect(tile?.className).toContain("dark:bg-logo-plate");
    expect(tile?.className).toContain("bg-muted");
  });

  it("keeps the monogram on the plain tile when the logo fails", () => {
    const { container } = render(
      <SourceMark
        source={{ id: "attio", name: "Attio", domain: "attio.com" }}
      />
    );
    const img = container.querySelector("img");
    if (!img) throw new Error("no logo");
    fireEvent.error(img);
    const tile = container.firstElementChild;
    expect(tile?.textContent).toBe("A");
    expect(tile?.className).not.toContain("dark:bg-logo-plate");
  });

  it("makes no request for something we built", () => {
    const { container } = render(
      <SourceMark source={{ id: "sdk", name: "Events SDK" }} />
    );
    expect(container.querySelector("img")).toBeNull();
    expect(container.firstElementChild?.className).not.toContain(
      "dark:bg-logo-plate"
    );
  });

  // Catalog cards put the mark in ReUI's elevated IconTile; the plate stays.
  it("keeps the dark-mode plate inside the icon tile", () => {
    const { container } = render(
      <SourceMark
        source={{ id: "attio", name: "Attio", domain: "attio.com" }}
        variant="tile"
      />
    );
    const tile = container.firstElementChild;
    expect(tile?.getAttribute("data-slot")).toBe("icon-tile");
    expect(tile?.getAttribute("data-variant")).toBe("elevated");
    expect(tile?.className).toContain("dark:bg-logo-plate");
  });
});
