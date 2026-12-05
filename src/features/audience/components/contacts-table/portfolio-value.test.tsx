import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ContactRow } from "../../utils/contact-row";
import { PortfolioValue } from "./portfolio-value";

const row = (over: Partial<ContactRow>): ContactRow =>
  ({
    portfolioUsd: 1200,
    onchainAsOf: null,
    onchainPartial: null,
    ...over,
  }) as ContactRow;

describe("PortfolioValue", () => {
  it("shows a dash, not $0, when the wallet has no portfolio figure", () => {
    const { container } = render(
      <PortfolioValue row={row({ portfolioUsd: undefined })} />
    );
    expect(container).toHaveTextContent("-");
    expect(container).not.toHaveTextContent("$0");
  });

  it("marks a partial figure and says what it is as of", () => {
    const { container } = render(
      <PortfolioValue
        row={row({
          onchainAsOf: "2026-11-03T10:00:00.000Z",
          onchainPartial: true,
        })}
      />
    );
    expect(container).toHaveTextContent("$1,200*");
    const title = container.querySelector("[title]")?.getAttribute("title");
    expect(title).toContain("as of 3 Nov 2026");
    expect(title).toContain("partial");
  });

  it("does not claim complete when freshness is unknown", () => {
    const { container } = render(<PortfolioValue row={row({})} />);
    expect(container).toHaveTextContent("$1,200");
    expect(container).not.toHaveTextContent("*");
    expect(container.querySelector("[title]")?.getAttribute("title")).toBe(
      "Portfolio value"
    );
  });
});
