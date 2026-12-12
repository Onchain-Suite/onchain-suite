import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ProfileDetailsSummary from "./profile-details-summary";

const renderSummary = (timezone: string) =>
  render(
    <ProfileDetailsSummary
      fullName="Ada Lovelace"
      email="ada@example.com"
      timezone={timezone}
      preferences={[]}
    />
  );

const timezoneValue = () =>
  screen.getByText("Timezone").closest("div") as HTMLElement;

describe("ProfileDetailsSummary timezone", () => {
  it("shows the timezone when known", () => {
    renderSummary("Europe/Paris");
    expect(within(timezoneValue()).getByText("Europe/Paris")).toBeVisible();
  });

  it.each(["", "   "])(
    "shows a hyphen with a No data label for %j, never UTC",
    (timezone) => {
      renderSummary(timezone);
      const cell = timezoneValue();
      expect(within(cell).getByText("-")).toBeInTheDocument();
      expect(within(cell).getByText("No data")).toHaveClass("sr-only");
      expect(screen.queryByText("UTC")).toBeNull();
    }
  );
});
