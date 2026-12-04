import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { readReachable, SegmentStatTiles } from "./segment-stat-tiles";

describe("SegmentStatTiles", () => {
  it("reads the API's per-channel reach, or null when it is missing", () => {
    expect(readReachable({ email: 12, push: 3 })).toEqual({
      email: 12,
      push: 3,
    });
    expect(readReachable(null)).toBeNull();
    expect(readReachable({ email: 12 })).toBeNull();
  });

  it("shows reach per channel instead of a fabricated $0 revenue", () => {
    render(
      <SegmentStatTiles size={1234} reachable={{ email: 1200, push: 34 }} />
    );
    expect(screen.getByText("1,234")).toBeInTheDocument();
    expect(screen.getByText("1,200")).toBeInTheDocument();
    expect(screen.getByText("34")).toBeInTheDocument();
    expect(screen.queryByText("$0")).toBeNull();
  });

  it("renders unknown reach as missing, not 0", () => {
    render(<SegmentStatTiles size={null} reachable={null} />);
    expect(screen.getByText("Resolved on use")).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
  });
});
