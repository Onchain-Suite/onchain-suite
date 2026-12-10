import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChannelDots } from "./channel-dots";

const NONE = { email: false, push: false, x: false };

describe("ChannelDots", () => {
  it("shows a reachable email as reachable", () => {
    render(<ChannelDots reach={{ ...NONE, email: true }} />);
    expect(screen.getByLabelText("Reachable by email")).toBeTruthy();
  });

  // The staging contact that read as email-reachable after unsubscribing.
  it("shows an unsubscribed email muted and says so, never as reachable", () => {
    render(
      <ChannelDots reach={{ ...NONE, push: true }} emailOptOut="unsubscribed" />
    );
    expect(screen.queryByLabelText("Reachable by email")).toBeNull();
    const off = screen.getByLabelText("Email: Unsubscribed");
    expect(off.parentElement?.getAttribute("title")).toBe(
      "Email: Unsubscribed"
    );
    expect(screen.getByLabelText("Reachable by in-app push")).toBeTruthy();
  });

  it("renders nothing with no channel and no opt-out", () => {
    const { container } = render(<ChannelDots reach={NONE} />);
    expect(container.firstChild).toBeNull();
  });
});
