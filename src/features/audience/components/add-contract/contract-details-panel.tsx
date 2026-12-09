"use client";

import {
  Alert02Icon,
  CheckmarkBadge01Icon,
  InformationCircleIcon,
} from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import type { ContractExplorerDetail } from "@/audience/contracts";
import type { LookupProblem } from "@/audience/utils/contract-index";

const EXPLORER_NOTE: Record<string, string> = {
  plan: "Our block explorer plan does not cover this chain, so only Sourcify was checked.",
  key: "The block explorer is not configured on this workspace's server, so only Sourcify was checked.",
  chain:
    "The block explorer does not serve this chain, so only Sourcify was checked.",
  network: "The block explorer did not answer, so only Sourcify was checked.",
};

const short = (address: string) =>
  `${address.slice(0, 8)}…${address.slice(-6)}`;

interface FactProps {
  term: string;
  children: React.ReactNode;
}

function Fact({ term, children }: FactProps) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{term}</dt>
      <dd className="min-w-0 truncate text-sm text-foreground">{children}</dd>
    </div>
  );
}

export interface ContractDetailsPanelProps {
  looking: boolean;
  detail: ContractExplorerDetail | undefined;
  problem: LookupProblem | null;
  onRetry: () => void;
  /** Rendered under the "not verified" note: the paste-ABI field. */
  pasteFallback: React.ReactNode;
}

/**
 * What the lookup found: name, verified, proxy and implementation, compiler
 * and deployment. Loading, not verified (with the paste box), busy explorer
 * and failure each have their own state.
 */
export function ContractDetailsPanel({
  looking,
  detail,
  problem,
  onRetry,
  pasteFallback,
}: ContractDetailsPanelProps) {
  if (looking) {
    return (
      <div
        className="flex flex-col gap-2"
        aria-busy="true"
        aria-label="Looking up the contract"
      >
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-16 w-full rounded-lg" />
      </div>
    );
  }

  if (problem?.kind === "unverified") {
    return (
      <div className="flex flex-col gap-3">
        <Alert variant="warning">
          <Icon icon={Alert02Icon} />
          <AlertTitle>Not verified</AlertTitle>
          <AlertDescription>
            {problem.message}
            {problem.explorer && EXPLORER_NOTE[problem.explorer]
              ? ` ${EXPLORER_NOTE[problem.explorer]}`
              : ""}
          </AlertDescription>
        </Alert>
        {pasteFallback}
      </div>
    );
  }

  if (problem) {
    return (
      <Alert
        variant={problem.kind === "rate-limited" ? "warning" : "destructive"}
      >
        <Icon icon={Alert02Icon} />
        <AlertTitle>
          {problem.kind === "rate-limited"
            ? "Explorer busy"
            : problem.kind === "invalid"
              ? "Check the chain and address"
              : "Lookup failed"}
        </AlertTitle>
        <AlertDescription>{problem.message}</AlertDescription>
        {problem.kind !== "invalid" ? (
          <AlertAction>
            <Button size="sm" variant="outline" onClick={onRetry}>
              Try again
            </Button>
          </AlertAction>
        ) : null}
      </Alert>
    );
  }

  if (!detail) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon
          icon={InformationCircleIcon}
          className="size-4"
          aria-hidden="true"
        />
        Enter an address and we will fetch its ABI, proxy and events.
      </p>
    );
  }

  return (
    <Frame spacing="sm">
      <FramePanel>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            {detail.name ?? "Unnamed contract"}
          </span>
          {detail.verified ? (
            <Badge variant="success-light" radius="full">
              <Icon
                icon={CheckmarkBadge01Icon}
                className="size-3"
                aria-hidden="true"
              />
              Verified
            </Badge>
          ) : (
            <Badge variant="warning-light" radius="full">
              Inferred ABI
            </Badge>
          )}
          {detail.proxy ? (
            <Badge variant="info-light" radius="full">
              Proxy
            </Badge>
          ) : null}
        </div>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          <Fact term="Address">
            <span className="font-mono" title={detail.address}>
              {short(detail.address)}
            </span>
          </Fact>
          {detail.proxy ? (
            <Fact term="Implementation">
              <span className="font-mono" title={detail.proxy.implementation}>
                {short(detail.proxy.implementation)}
              </span>
            </Fact>
          ) : null}
          <Fact term="Compiler">{detail.compilerVersion ?? "Unknown"}</Fact>
          <Fact term="Deployed at block">
            {typeof detail.deployment?.blockNumber === "number"
              ? detail.deployment.blockNumber.toLocaleString("en-US")
              : "Found when indexing starts"}
          </Fact>
          <Fact term="Events">{detail.events.length}</Fact>
        </dl>
        {detail.proxy ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Events from the implementation are merged with the proxy&apos;s own.
          </p>
        ) : null}
      </FramePanel>
    </Frame>
  );
}
