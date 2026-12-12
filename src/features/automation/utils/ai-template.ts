import type { DescribeAutomationResponse } from "../contracts";
import type { ProtocolTemplate } from "../data/protocol-templates";

/**
 * The AI's described Loop as a template the Plays' own builder understands. A
 * missing name becomes "Untitled Loop"; a missing description stays empty.
 */
export function aiTemplate(
  described: Pick<DescribeAutomationResponse, "name" | "description" | "steps">
): ProtocolTemplate {
  return {
    id: "ai-described",
    family: "welcome-onboard",
    name: described.name || "Untitled Loop",
    description: described.description || "",
    icon: "✨",
    estimatedReach: 0,
    uses: 0,
    tags: [],
    steps: described.steps,
  };
}
