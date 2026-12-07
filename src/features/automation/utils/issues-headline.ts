/**
 * The panel header's one-line summary: "2 issues block go-live · 1 warning".
 * Empty parts are dropped; both empty gives an empty string.
 */
export function issuesHeadline(errorCount: number, warningCount: number) {
  return [
    errorCount > 0
      ? `${errorCount} ${errorCount === 1 ? "issue blocks" : "issues block"} go-live`
      : "",
    warningCount > 0
      ? `${warningCount} ${warningCount === 1 ? "warning" : "warnings"}`
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Whether an issue code is worth showing: local checks have no public code. */
export function isPublicIssueCode(code: string | undefined | null) {
  return Boolean(code) && !String(code).startsWith("local.");
}
