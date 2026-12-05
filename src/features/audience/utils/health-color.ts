/**
 * Health tiers map to the semantic status family used across the app
 * (success = healthy, warning = cooling, error = at risk), with tokens
 * so both themes read clearly.
 */
export function getHealthColor(score: number): string {
  if (score >= 70) return "text-success";
  if (score >= 40) return "text-warning";
  return "text-error";
}

export function getHealthBarColor(score: number): string {
  if (score >= 70) return "bg-success";
  if (score >= 40) return "bg-warning";
  return "bg-error";
}
