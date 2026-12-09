import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NumberedSteps } from "./numbered-steps";

describe("NumberedSteps", () => {
  it("renders the steps in order as one list", () => {
    render(<NumberedSteps steps={["Open the dashboard", "Copy the key"]} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]?.textContent).toBe("1Open the dashboard");
    expect(items[1]?.textContent).toBe("2Copy the key");
  });
});
