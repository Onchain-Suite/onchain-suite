import {
  Alert02Icon,
  Building03Icon,
  CheckmarkCircle02Icon,
  Mail01Icon,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import type { EmailDomainSummary } from "@/audience";
import type { AutomationReport } from "@/automation/automation-report.service";
import { domainSummaryExclusions } from "@/automation/utils/email-kinds";
import { formatCount } from "@/automation/utils/report-chart-format";

const BuildingOffice2Icon = hugeicon(Building03Icon, "BuildingOffice2Icon");
const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");
const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");
const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

interface StatsFootnotesProps {
  report: AutomationReport;
  domains: EmailDomainSummary | undefined;
}

export function StatsFootnotes({ report, domains }: StatsFootnotesProps) {
  const { totals } = report;
  return (
    <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
      <p className="inline-flex items-start gap-1.5">
        <CheckCircleIcon
          aria-hidden="true"
          className="mt-0.5 h-3.5 w-3.5 shrink-0"
        />
        <span>
          Enrolments count every entry into an automation, the same way the
          Automations list does: a contact who re-enters counts again, and
          wallet-only contacts count too ({formatCount(totals.entriesLast30d)}{" "}
          in the last 30 days). Delivered, open rate and CTR come from each
          automation&apos;s message stats.
        </span>
      </p>
      <p className="inline-flex items-start gap-1.5">
        <EnvelopeIcon
          aria-hidden="true"
          className="mt-0.5 h-3.5 w-3.5 shrink-0"
        />
        <span>
          Enrolments include contacts still waiting to confirm a double opt-in
          email ({formatCount(totals.optInEmailsSent)} in the last 30 days),
          because they become entries when they confirm.
        </span>
      </p>
      <p className="inline-flex items-start gap-1.5">
        <BuildingOffice2Icon
          aria-hidden="true"
          className="mt-0.5 h-3.5 w-3.5 shrink-0"
        />
        <span>
          A valid company domain is any email domain that is not a consumer
          provider (Gmail, Yahoo, Outlook, iCloud, Proton and similar) or a
          disposable inbox service; disposable addresses count with the consumer
          providers. Email types are classified by the server.{" "}
          {domainSummaryExclusions(domains)}
        </span>
      </p>
      {report.automationsTruncated ? (
        <p className="inline-flex items-start gap-1.5 text-warning">
          <ExclamationTriangleIcon
            aria-hidden="true"
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
          />
          <span>
            This workspace has more automations than the stats view reads in one
            pass, so the totals cover only the first ones returned.
          </span>
        </p>
      ) : null}
    </div>
  );
}
