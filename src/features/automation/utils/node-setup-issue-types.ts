export interface NodeSetupIssue {
  /** The code the backend would raise for this, so copy is shared. */
  code: string;
  /** What is missing, phrased for the step's own subtitle. */
  message: string;
}
