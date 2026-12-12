export const asText = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

export const readNodeId = (entry: Record<string, unknown>): string =>
  asText(entry.nodeId) ||
  asText(entry.node_id) ||
  asText(entry.stepId) ||
  asText(entry.step_id) ||
  asText(entry.node) ||
  asText(entry.id);
