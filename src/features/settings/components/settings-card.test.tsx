import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  DefinitionGrid,
  SettingsCard,
  SettingsStepper,
  StatTile,
  StatusPill,
  UsageMeter,
} from "./settings-card";

describe("SettingsCard", () => {
  it("renders the header, action and body", () => {
    render(
      <SettingsCard
        title="Title"
        description="Desc"
        action={<button type="button">Act</button>}
        id="sec"
        replayBlock
      >
        Body
      </SettingsCard>
    );
    expect(screen.getByRole("heading", { name: "Title" })).toBeInTheDocument();
    expect(screen.getByText("Desc")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Act" })).toBeInTheDocument();
    expect(screen.getByText("Body")).toBeInTheDocument();
    const section = document.getElementById("sec");
    expect(section).toHaveAttribute("data-replay-block", "");
  });

  it("omits the body and description when absent, but keeps a 0 child", () => {
    const { rerender } = render(<SettingsCard title="T" />);
    expect(document.querySelector(".border-t")).toBeNull();
    expect(document.querySelector("p")).toBeNull();
    rerender(<SettingsCard title="T">{0}</SettingsCard>);
    expect(document.querySelector(".border-t")).toHaveTextContent("0");
  });
});

describe("DefinitionGrid", () => {
  it("shows a dash for a missing value", () => {
    render(
      <DefinitionGrid
        items={[
          { label: "A", value: "x" },
          { label: "B", value: null },
        ]}
      />
    );
    expect(screen.getByText("x")).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
  });
});

describe("SettingsStepper", () => {
  it("marks earlier steps complete and numbers the rest", () => {
    render(<SettingsStepper steps={["One", "Two", "Three"]} current={1} />);
    expect(screen.getByText("Two")).toHaveClass("font-medium");
    expect(screen.getByText("Three")).toHaveClass("text-muted-foreground");
    expect(screen.queryByText("1")).toBeNull();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });
});

describe("StatusPill", () => {
  it("defaults to neutral and adds a dot only for success", () => {
    const { rerender } = render(<StatusPill>Idle</StatusPill>);
    expect(screen.getByText("Idle")).toHaveClass("bg-muted");
    expect(screen.getByText("Idle").querySelector("span")).toBeNull();
    rerender(<StatusPill tone="success">Live</StatusPill>);
    expect(screen.getByText("Live")).toHaveClass("bg-success-bg");
    expect(screen.getByText("Live").querySelector("span")).not.toBeNull();
    rerender(<StatusPill tone="pending">Wait</StatusPill>);
    expect(screen.getByText("Wait")).toHaveClass("bg-warning-bg");
    rerender(<StatusPill tone="danger">Bad</StatusPill>);
    expect(screen.getByText("Bad")).toHaveClass("bg-error-bg");
  });
});

describe("StatTile", () => {
  it("renders label and value", () => {
    render(<StatTile label="Plan">Pro</StatTile>);
    expect(screen.getByText("Plan")).toBeInTheDocument();
    expect(screen.getByText("Pro")).toBeInTheDocument();
  });
});

describe("UsageMeter", () => {
  const bar = (container: HTMLElement) =>
    container.querySelector<HTMLElement>("[style]");

  it("sizes the bar to the used share", () => {
    const { container } = render(
      <UsageMeter label="Sends" used={50} limit={200} />
    );
    expect(bar(container)).toHaveStyle({ width: "25%" });
    expect(bar(container)).toHaveClass("bg-primary");
  });

  it("warns at 90 percent and caps at 100", () => {
    const { container } = render(
      <UsageMeter label="Sends" used={500} limit={100} />
    );
    expect(bar(container)).toHaveStyle({ width: "100%" });
    expect(bar(container)).toHaveClass("bg-warning");
  });

  it("renders an empty bar for a zero limit and keeps a real 0 used", () => {
    const { container } = render(
      <UsageMeter label="Sends" used={0} limit={0} />
    );
    expect(bar(container)).toHaveStyle({ width: "0%" });
    expect(container).toHaveTextContent("0 / 0");
  });

  it("uses the given formatter", () => {
    render(
      <UsageMeter label="Spend" used={5} limit={10} format={(n) => `$${n}`} />
    );
    expect(screen.getByText("$5")).toBeInTheDocument();
  });
});
