import { FlashIcon, ViewIcon } from "@hugeicons/core-free-icons";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EventsHealth } from "./events-health";
import type { ContractIndexView } from "@/audience/contracts";
import type { IndexedContractRow } from "@/integrations/utils/contract-rows";
import { contractsTile, productEventsTile } from "@/integrations/utils/events";

const liveRow = (address: string): IndexedContractRow => ({
  key: address,
  chain: "base-mainnet",
  address,
  label: null,
  index: { id: address, phase: "live" } as ContractIndexView,
});

describe("EventsHealth", () => {
  it("shows a state badge only once the data says something", () => {
    render(
      <EventsHealth
        items={[
          { tile: contractsTile(undefined), icon: FlashIcon },
          {
            tile: contractsTile([liveRow("0xa"), liveRow("0xb")]),
            icon: FlashIcon,
          },
        ]}
      />
    );
    const health = screen.getByRole("region", { name: "Data health" });
    expect(health).toHaveTextContent("Checking…");
    expect(health).toHaveTextContent("2 indexed");
    // One badge: the checking tile claims nothing.
    expect(screen.getAllByText("Live")).toHaveLength(1);
  });

  it("names each state in words", () => {
    render(
      <EventsHealth
        items={[
          { tile: contractsTile(null), icon: FlashIcon },
          { tile: contractsTile([]), icon: FlashIcon },
          {
            tile: productEventsTile({ events: [], windowDays: 30 }),
            icon: FlashIcon,
          },
        ]}
      />
    );
    expect(screen.getByText("Error")).toBeInTheDocument();
    expect(screen.getByText("Not set up")).toBeInTheDocument();
    expect(screen.getByText("Waiting")).toBeInTheDocument();
  });

  it("offers a menu only on tiles with real actions", () => {
    render(
      <EventsHealth
        items={[
          {
            tile: contractsTile([liveRow("0xa")]),
            icon: FlashIcon,
            actions: [{ label: "Show", icon: ViewIcon, onSelect: vi.fn() }],
          },
          { tile: productEventsTile(undefined), icon: FlashIcon },
        ]}
      />
    );
    expect(
      screen.getByRole("button", { name: "Contracts actions" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Product events actions" })
    ).toBeNull();
  });
});
