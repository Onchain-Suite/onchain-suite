import { Alert02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";

export interface DnsAlertsProps {
  /** Records blocked by something already in the zone. */
  conflicts: number;
  /** Plain-language fixes the DNS check returned, in order. */
  fixes: readonly string[];
}

/**
 * What stands between a waiting domain and verified, said before the records:
 * how many are blocked by an existing record, and the fixes the check found.
 */
export function DnsAlerts({ conflicts, fixes }: DnsAlertsProps) {
  return (
    <>
      {conflicts > 0 ? (
        <Alert variant="warning">
          <Icon icon={Alert02Icon} />
          <AlertTitle className="line-clamp-none">
            {conflicts === 1
              ? "1 record is blocked"
              : `${String(conflicts)} records are blocked`}{" "}
            by something already in your DNS.
          </AlertTitle>
          <AlertDescription>
            The fix is under each one marked below.
          </AlertDescription>
        </Alert>
      ) : null}

      {fixes.length > 0 ? (
        <Alert variant="warning">
          <Icon icon={Alert02Icon} />
          <AlertTitle>How to fix your DNS</AlertTitle>
          <AlertDescription>
            <ol className="flex list-decimal flex-col gap-1 pl-4 text-xs leading-5 text-foreground">
              {fixes.map((fix) => (
                <li key={fix}>{fix}</li>
              ))}
            </ol>
          </AlertDescription>
        </Alert>
      ) : null}
    </>
  );
}
