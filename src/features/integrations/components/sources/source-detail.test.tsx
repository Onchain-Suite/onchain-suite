import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SourceDetail } from "./source-detail";
import { SOURCES } from "@/integrations/data/sources";
import type { DataSource } from "@/integrations/types/sources";

const privy = SOURCES.find((s) => s.id === "privy") as DataSource;

function renderDetail(status?: DataSource["status"]) {
  const onBack = vi.fn();
  const onConnect = vi.fn();
  render(
    <SourceDetail
      source={privy}
      status={status}
      onBack={onBack}
      onConnect={onConnect}
    />
  );
  return { onBack, onConnect };
}

describe("SourceDetail", () => {
  it("lays out the facts and the write-up", () => {
    renderDetail();
    expect(screen.getByRole("heading", { name: "Privy" })).toBeTruthy();
    for (const label of [
      "Category",
      "Built by",
      "Data arrives",
      "Contributes",
    ]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    for (const title of [
      "Overview",
      "How it works",
      "What it can trigger",
      "Configure",
    ]) {
      expect(screen.getByRole("heading", { name: title })).toBeTruthy();
    }
    expect(screen.getAllByRole("listitem")).toHaveLength(
      privy.how?.length ?? 0
    );
  });

  it("offers Connect until the source is connected", () => {
    const { onConnect } = renderDetail("available");
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(onConnect).toHaveBeenCalledWith(privy);
    expect(screen.queryByText("Connected")).toBeNull();
  });

  it("says it is connected and offers Manage once it is", () => {
    const { onConnect } = renderDetail("connected");
    expect(screen.getByText("Connected")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Manage" }));
    expect(onConnect).toHaveBeenCalledWith(privy);
  });

  // Push sources have no credential connector, but their dialog (URL, sample
  // body, last request) is still where you manage them once events arrive.
  it.each(["zapier", "segment", "indexer"])(
    "offers Manage on a connected push source (%s)",
    (id) => {
      const source = SOURCES.find((s) => s.id === id) as DataSource;
      const onConnect = vi.fn();
      render(
        <SourceDetail
          source={source}
          status="connected"
          onBack={vi.fn()}
          onConnect={onConnect}
        />
      );
      fireEvent.click(screen.getByRole("button", { name: "Manage" }));
      expect(onConnect).toHaveBeenCalledWith(source);
    }
  );

  it("offers nothing to press for a source on the roadmap", () => {
    renderDetail("soon");
    expect(screen.getByText("Not available yet")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Connect" })).toBeNull();
  });

  // Wallet kits with no user API are set up on the Our SDK card instead.
  it("shows the wallet-kit snippets on Our SDK only", () => {
    const sdk = SOURCES.find((s) => s.id === "sdk") as DataSource;
    render(<SourceDetail source={sdk} onBack={vi.fn()} onConnect={vi.fn()} />);
    expect(
      screen.getByRole("heading", { name: "Works with your wallet kit" })
    ).toBeTruthy();
    for (const kit of ["Reown", "Web3Auth", "Magic"]) {
      expect(screen.getByRole("tab", { name: kit })).toBeTruthy();
    }
    expect(
      screen.getByText(/useAppKitAccount\(\) gives the address/)
    ).toBeTruthy();
  });

  it("has no wallet-kit section on other sources", () => {
    renderDetail();
    expect(
      screen.queryByRole("heading", { name: "Works with your wallet kit" })
    ).toBeNull();
  });

  it("goes back to the directory", () => {
    const { onBack } = renderDetail();
    fireEvent.click(screen.getByRole("button", { name: "Sources" }));
    expect(onBack).toHaveBeenCalled();
  });
});
