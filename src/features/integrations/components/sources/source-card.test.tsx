import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SourceCard } from "./source-card";
import type { DataSource } from "@/integrations/types/sources";

const attio: DataSource = {
  id: "attio",
  name: "Attio",
  kind: "pipe",
  domain: "attio.com",
  by: "Attio",
  status: "available",
  freshness: "scheduled",
  lane: "list",
  gives: "Companies and people from your CRM",
};

describe("SourceCard", () => {
  it("is one button named for the tool first, badge and all", () => {
    const onOpen = vi.fn();
    render(<SourceCard source={attio} onOpen={onOpen} />);

    // The badge is drawn top right but read after the name.
    const card = screen.getByRole("button", { name: /^Attio/ });
    expect(card).toHaveTextContent("Not set up");
    expect(card).toHaveTextContent("Scheduled");
    expect(card).toHaveTextContent("Contacts");

    fireEvent.click(card);
    expect(onOpen).toHaveBeenCalledWith(attio);
  });

  it("shows the live state over the catalog one", () => {
    render(<SourceCard source={attio} status="connected" onOpen={vi.fn()} />);
    const card = screen.getByRole("button", { name: /^Attio/ });
    expect(card).toHaveTextContent("Connected");
    expect(card).not.toHaveTextContent("Not set up");
  });

  it("dims a connector that is not built yet", () => {
    const { container } = render(
      <SourceCard source={attio} status="soon" onOpen={vi.fn()} />
    );
    expect(screen.getByRole("button")).toHaveTextContent("Soon");
    expect(container.firstElementChild?.className).toContain("opacity-70");
  });
});
