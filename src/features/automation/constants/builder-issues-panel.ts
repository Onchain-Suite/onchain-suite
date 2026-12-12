/** Row and icon colours per issue severity, from semantic tokens only. */
export const SEVERITY_STYLES = {
  error: {
    row: "border-error/30 bg-error-bg hover:border-error/50",
    icon: "text-error",
  },
  warning: {
    row: "border-warning/30 bg-warning-bg hover:border-warning/50",
    icon: "text-warning",
  },
} as const;
