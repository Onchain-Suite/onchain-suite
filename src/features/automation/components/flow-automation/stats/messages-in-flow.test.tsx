import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MessagesInFlow } from "./messages-in-flow";
import { buildMessageRows } from "@/features/automation/utils/message-stats";

describe("MessagesInFlow", () => {
  it("shows - for an in-app step whose engagement is not tracked", () => {
    const rows = buildMessageRows(
      [{ id: "p1", type: "send_inapp", data: { title: "Hello" } }],
      {
        messages: [
          {
            nodeId: "p1",
            sent: 7,
            delivered: 0,
            opened: 0,
            clicked: 0,
            engagementAvailable: false,
          },
        ],
      }
    );
    render(<MessagesInFlow rows={rows} />);
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
    expect(screen.getAllByText("-")).toHaveLength(2);
  });

  it("shows in-app views and clicks, with no stale not-tracked note", () => {
    const rows = buildMessageRows(
      [{ id: "p1", type: "send_inapp", data: { title: "Hello" } }],
      {
        engagementAvailable: true,
        messages: [
          {
            nodeId: "p1",
            channel: "inapp",
            sent: 7,
            delivered: 7,
            viewed: 4,
            clicked: 2,
          },
        ],
      }
    );
    render(<MessagesInFlow rows={rows} />);
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.queryByText(/aren't tracked/)).not.toBeInTheDocument();
  });
});
