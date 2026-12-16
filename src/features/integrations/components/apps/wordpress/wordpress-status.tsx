import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";

import { formatRelativeTime } from "@/lib/date";

import type { WordPressEndpoint } from "@/integrations/contracts";
import { activityLine } from "@/integrations/utils/lead-routing";
import { wordpressDeliveryErrorCopy } from "@/integrations/utils/wordpress";

const LEADS = ["submission saved", "submissions saved"] as const;

export interface WordPressStatusProps {
  endpoint: WordPressEndpoint;
}

/** What has arrived: saved submissions, the last test, and the last
 *  problem in plain words. */
export function WordPressStatus({ endpoint }: WordPressStatusProps) {
  const problem = endpoint.lastError
    ? wordpressDeliveryErrorCopy(endpoint.lastError)
    : null;
  const live = endpoint.deliveries > 0;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-foreground">
            WordPress endpoint
          </span>
          <Badge variant={live ? "success-light" : "info-light"} radius="full">
            {live ? "Receiving" : "Waiting for a submission"}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {activityLine(
            endpoint.deliveries,
            LEADS,
            endpoint.lastDeliveryAt,
            formatRelativeTime
          )}
          {endpoint.lastTestAt
            ? `. Last test ${formatRelativeTime(endpoint.lastTestAt)}`
            : ". No test yet"}
        </p>
      </div>
      {problem && endpoint.lastError ? (
        <Alert variant={problem.tone}>
          <AlertTitle>
            {endpoint.lastError === "LEAD_REPLAY_QUEUED"
              ? "Retrying a submission"
              : "Last submission problem"}
            {endpoint.lastErrorAt
              ? `, ${formatRelativeTime(endpoint.lastErrorAt)}`
              : ""}
          </AlertTitle>
          <AlertDescription>{problem.text}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
