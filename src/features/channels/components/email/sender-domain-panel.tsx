"use client";

import {
  Alert02Icon,
  ArrowDown01Icon,
  RefreshIcon,
} from "@hugeicons/core-free-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Icon } from "@/components/common";
import { Alert, AlertAction, AlertDescription } from "@/components/reui/alert";
import { Badge, type BadgeProps } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { cn } from "@/lib/utils";

import { DeleteDomainButton } from "./delete-domain-button";
import { DnsAlerts } from "./dns-alerts";
import { DnsRecordsTable } from "./dns-records-table";
import { DomainFileActions } from "./domain-file-actions";
import { channelsKeys, channelsQueries } from "@/channels/channels.queries";
import { useNow } from "@/channels/hooks/use-now";
import { useZoneOf } from "@/channels/hooks/use-zone-of";
import {
  ago,
  dnsProgress,
  progressPercent,
  provisionedRecords,
} from "@/channels/utils/dns-view";
import {
  normalizeDomainStatus,
  type SenderDomain,
} from "@/channels/utils/domain-status";
import {
  isTimeoutError,
  RECHECK_TIMEOUT_MESSAGE,
} from "@/channels/utils/recheck-error";
import { senderIdentitiesKeys, senderIdentitiesService } from "@/settings";

interface StatusStyle {
  label: string;
  variant: BadgeProps["variant"];
}

const STATUS: Record<SenderDomain["status"], StatusStyle> = {
  verified: { label: "Verified", variant: "success-light" },
  pending: { label: "Waiting on DNS", variant: "warning-light" },
  failed: { label: "Failed", variant: "destructive-light" },
};

export interface SenderDomainPanelProps {
  domain: SenderDomain;
  organizationId: string | null;
  /** Leads the exported CSV's filename. */
  orgName?: string;
}

/**
 * One sending domain: its name, how many of its records have been found, and
 * the records themselves. Branded email cannot send until every record
 * resolves, so this is the gate. A verified domain keeps its records folded
 * away; one still waiting shows them, because adding them is the whole job.
 */
export function SenderDomainPanel({
  domain,
  organizationId,
  orgName,
}: SenderDomainPanelProps) {
  const queryClient = useQueryClient();
  const verified = domain.status === "verified";
  const [showRecords, setShowRecords] = useState(false);
  const [full, setFull] = useState(false);
  const open = !verified || showRecords;
  const orgId = organizationId ?? undefined;

  const dnsQuery = useQuery({
    ...channelsQueries.domainDns(domain.id, orgId),
    enabled: open && Boolean(organizationId),
  });

  // Idempotent, so it is safe to run when the records are first shown; cached
  // so coming back to the tab does not provision again.
  const provisionQuery = useQuery({
    ...channelsQueries.domainProvision(domain.id, orgId),
    enabled: open && !verified && Boolean(organizationId),
  });

  const dns = dnsQuery.data;
  const hasReport = Boolean(dns && dns.records.length > 0);
  const records = useMemo(
    () =>
      dns && dns.records.length > 0
        ? dns.records
        : provisionedRecords(provisionQuery.data),
    [dns, provisionQuery.data]
  );
  const progress = useMemo(() => dnsProgress(records), [records]);
  // Null until the public suffix list has loaded: whole names until then.
  const zone = useZoneOf(domain.domain);
  const loading =
    dnsQuery.isLoading || (!hasReport && provisionQuery.isLoading);
  const now = useNow(!verified && dnsQuery.dataUpdatedAt > 0);
  const recordsError = dnsQuery.isError && records.length === 0;

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: senderIdentitiesKeys.all,
      }),
      queryClient.invalidateQueries({
        queryKey: channelsKeys.domainDns(domain.id),
      }),
    ]);

  const recheck = useMutation({
    mutationFn: () => senderIdentitiesService.recheckDomain(domain.id, orgId),
    onSuccess: async (result) => {
      await refresh();
      if (normalizeDomainStatus(result?.status) === "verified") {
        toast.success(`${domain.domain} verified. Email can send.`);
      }
    },
    onError: async (error: unknown) => {
      // A slow provider check can outlast the request. It very likely keeps
      // running server-side, so refresh and say it is in progress instead of
      // surfacing a raw timeout as a failure.
      if (isTimeoutError(error)) {
        await refresh();
        toast.message(RECHECK_TIMEOUT_MESSAGE);
        return;
      }
      toast.error(
        error instanceof Error ? error.message : "Couldn't check the domain"
      );
    },
  });

  const remove = useMutation({
    mutationFn: () => senderIdentitiesService.deleteDomain(domain.id, orgId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: senderIdentitiesKeys.all,
      });
      toast.success(
        verified
          ? "Domain removed. Branded email can no longer send from it."
          : "Domain removed"
      );
    },
    onError: (error: unknown) =>
      toast.error(
        error instanceof Error ? error.message : "Couldn't remove the domain"
      ),
  });

  const summary = verified ? (
    <>
      {hasReport ? `All ${String(progress.total)} records found. ` : null}
      Email sends from <b className="text-foreground">{domain.domain}</b>.
    </>
  ) : loading ? null : records.length === 0 ? (
    "No records to add yet. Check again in a moment."
  ) : !hasReport || progress.unchecked ? (
    <>
      Add these {progress.total} records at your DNS provider, or import them
      all at once as a zone file.
    </>
  ) : (
    <>
      <b className="text-foreground">
        {progress.found} of {progress.total}
      </b>{" "}
      found.{" "}
      {progress.left > 0 ? `${String(progress.left)} still to fix.` : null}
    </>
  );

  return (
    <Frame
      spacing="default"
      stacked
      role="region"
      aria-label={`Sending domain ${domain.domain}`}
    >
      <FramePanel className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <code className="truncate font-mono text-sm font-semibold text-foreground">
              {domain.domain}
            </code>
            <Badge variant={STATUS[domain.status].variant} radius="full">
              {STATUS[domain.status].label}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {open && records.length > 0 ? (
              <DomainFileActions
                domain={domain.domain}
                records={records}
                orgName={orgName}
              />
            ) : null}
            <DeleteDomainButton
              domain={domain.domain}
              status={domain.status}
              pending={remove.isPending}
              onConfirm={() => remove.mutate()}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div
            role="progressbar"
            aria-label="DNS records found"
            aria-valuemin={0}
            aria-valuemax={verified ? 1 : progress.total}
            aria-valuenow={verified ? 1 : progress.found}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <span
              className="block h-full rounded-full bg-success transition-[width] duration-300"
              style={{
                width: `${String(verified ? 100 : progressPercent(progress))}%`,
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {loading && !verified ? (
              <Skeleton className="h-5 w-72 max-w-full" />
            ) : (
              <p role="status" className="text-sm text-muted-foreground">
                {summary}
              </p>
            )}
            {verified ? (
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={showRecords}
                onClick={() => setShowRecords((v) => !v)}
              >
                {showRecords ? "Hide records" : "Show records"}
                <Icon
                  icon={ArrowDown01Icon}
                  className={cn(
                    "transition-transform",
                    showRecords && "rotate-180"
                  )}
                />
              </Button>
            ) : (
              <span className="inline-flex items-center gap-2.5 text-xs text-muted-foreground">
                {recheck.isPending
                  ? "Checking DNS…"
                  : dnsQuery.dataUpdatedAt > 0
                    ? `Checked ${ago(now - dnsQuery.dataUpdatedAt)}`
                    : null}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={recheck.isPending}
                  onClick={() => recheck.mutate()}
                >
                  <Icon
                    icon={RefreshIcon}
                    className={cn(recheck.isPending && "animate-spin")}
                  />
                  Check now
                </Button>
              </span>
            )}
          </div>
        </div>

        {verified ? null : (
          <DnsAlerts conflicts={progress.conflicts} fixes={dns?.fixes ?? []} />
        )}
      </FramePanel>

      {open && (loading || recordsError || records.length > 0) ? (
        <FramePanel>
          {loading ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ) : recordsError ? (
            <Alert variant="destructive">
              <Icon icon={Alert02Icon} />
              <AlertDescription>
                Couldn&apos;t load the records for this domain.
              </AlertDescription>
              <AlertAction>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => dnsQuery.refetch()}
                >
                  Retry
                </Button>
              </AlertAction>
            </Alert>
          ) : (
            <DnsRecordsTable
              domain={domain.domain}
              records={records}
              zone={zone}
              full={full}
              onFullChange={setFull}
              checked={hasReport && !progress.unchecked}
            />
          )}
        </FramePanel>
      ) : null}
    </Frame>
  );
}
