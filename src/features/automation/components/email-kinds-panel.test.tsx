import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmailKindsPanel } from "./email-kinds-panel";

describe("EmailKindsPanel", () => {
  it("shows company and personal counts with the rest as secondary", () => {
    render(
      <EmailKindsPanel
        scope="Distinct contacts ever enrolled"
        kinds={{
          company: 41,
          personal: 120,
          disposable: 3,
          wallet_placeholder: 57,
          invalid: 2,
          unknown: 0,
          total: 223,
        }}
      />
    );
    expect(screen.getByTestId("email-kind-company")).toHaveTextContent("41");
    expect(screen.getByTestId("email-kind-personal")).toHaveTextContent("120");
    expect(
      screen.getByTestId("email-kind-wallet_placeholder")
    ).toHaveTextContent("57");
    expect(screen.getByTestId("email-kind-unknown")).toHaveTextContent("0");
    expect(
      screen.getByText("Distinct contacts ever enrolled")
    ).toBeInTheDocument();
  });

  it("shows a labelled dash rather than 0 when the counts are unavailable", () => {
    render(<EmailKindsPanel scope="scope" kinds={null} />);
    for (const key of [
      "company",
      "personal",
      "disposable",
      "wallet_placeholder",
      "invalid",
      "unknown",
    ]) {
      const figure = screen.getByTestId(`email-kind-${key}`);
      expect(figure).toHaveTextContent("-");
      expect(figure).toHaveTextContent("No data");
    }
    expect(screen.queryByText("0")).toBeNull();
  });
});
