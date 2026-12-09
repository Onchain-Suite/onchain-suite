import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SETUP_GUIDES } from "../data/setup-guides";
import { ChannelFacts } from "./channel-facts";

describe("ChannelFacts", () => {
  it("says who it reaches, how it sends, who sets it up and the gotcha", () => {
    render(
      <ChannelFacts
        channel={{
          id: "telegram",
          label: "Telegram",
          status: "none",
          blocker: "No bot connected",
        }}
      />
    );
    expect(
      screen.getByText(
        "People who started your bot, or a channel's subscribers"
      )
    ).toBeTruthy();
    expect(screen.getByText("Broadcast post")).toBeTruthy();
    expect(
      screen.getByText("Whoever runs your Telegram bot or channel")
    ).toBeTruthy();
    expect(screen.getByText("About 5 min")).toBeTruthy();
    expect(screen.getByText(SETUP_GUIDES.telegram.gotcha)).toBeTruthy();
  });
});
