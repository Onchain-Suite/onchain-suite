/**
 * Canonical body of `PUT /campaigns/{id}/audience` - `{ profileIds,
 * segmentIds }`. Legacy `listIds` is accepted when reading a previously saved
 * selection but is never sent; the backend ignores it.
 */
export interface CampaignAudienceSelection {
  segmentIds: string[];
  /** Explicit profile/contact ids - backend requires the key to be an array. */
  profileIds?: string[];
  /**
   * Target every contact in the org, regardless of list/segment. When true the
   * backend ignores `profileIds`/`segmentIds` and resolves the full audience.
   * Sent (and echoed back by GET) only when set.
   */
  all?: boolean;
  /**
   * Withhold the campaign from contacts tagged `internal`/`team`.
   *
   * Always sent, never omitted when false: turning the exclusion back off has
   * to reach the server, and an omitted key would leave a stored `true` alone.
   * Absent on audiences saved before the flag existed, which read as false -
   * those campaigns have been mailing their internal contacts all along.
   */
  excludeInternal?: boolean;
  /** @deprecated Read-only fallback for audiences saved by older builds. */
  listIds?: string[];
}

export interface CampaignAudienceEstimate {
  recipients?: number;
  estimatedRecipients?: number;
  /** Canonical field per POST /campaigns/{id}/audience/estimate. */
  recipientCount?: number;
  excludedBySmartSending?: number;
  /**
   * Full "Don't send to" breakdown. The reason buckets are DISJOINT and
   * PARTITION the selection, so the arithmetic always closes:
   *
   *   totalWallets = emailReachable + noEmail + syntheticEmail + suppressed
   *                + invalidAddress + unsubscribed + pendingOptin
   *                + quarantined + excludedInternal
   *   recipientCount = max(0, emailReachable − messagedRecently)
   *
   * `excludedBySmartSending === messagedRecently`.
   *
   * `internal` and `excludedInternal` are DIFFERENT numbers and both are
   * needed: `internal` is how many of the selection carry the `internal`/`team`
   * tags, counted either way so the row can show a figure; `excludedInternal`
   * is how many are actually being withheld, which is 0 unless
   * `excludeInternal` is set. Only the second is part of the partition.
   *
   * `totalWallets` is the whole selection, including contacts with no email at
   * all; `emailReachable` is the one to show next to anything that says "with
   * an email".
   */
  totalWallets?: number;
  emailReachable?: number;
  noEmail?: number;
  syntheticEmail?: number;
  suppressed?: number;
  invalidAddress?: number;
  unsubscribed?: number;
  pendingOptin?: number;
  quarantined?: number;
  /** Internal/team contacts actually withheld; 0 unless `excludeInternal`. */
  excludedInternal?: number;
  /** The campaign's stored policy, echoed back so the row renders from it. */
  excludeInternal?: boolean;
  /** `noEmail + syntheticEmail`, kept for the single "no usable email" line. */
  missingEmail?: number;
  messagedRecently?: number;
  internal?: number;
  /**
   * How many reachable contacts the inactivity (sunset) filter WOULD drop -
   * contacts with no recorded engagement past the window. Shown as the
   * "Inactive" exclusion chip. Independent of whether it is applied.
   */
  sunsetExcluded?: number;
  /** Whether this campaign applies the inactivity filter (default true since 2026-11-22). */
  sunsetApplied?: boolean;
  /** The inactivity window in days, for the chip copy. */
  sunsetInactiveDays?: number;
  [key: string]: unknown;
}
