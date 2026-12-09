"use client";

import { Skeleton } from "@/components/ui/skeleton";

import { Notice } from "./notice";
import { useTransactionalCapabilities } from "@/transactional/hooks/use-capabilities";
import type { TransactionalPart } from "@/transactional/utils/capabilities";

const NAMES: Record<TransactionalPart, string> = {
  templates: "Templates",
  otp: "One-time codes",
  settings: "Transactional settings",
  layouts: "Layouts",
  triggers: "Chain triggers",
  simulator: "Test addresses",
  templateFilter: "Filtering the log by template",
};

export interface PartGateProps {
  part: TransactionalPart;
  children: React.ReactNode;
}

/**
 * Renders a part only once its endpoint answers. The tab bar already hides a
 * missing part; this covers a direct link or a bookmark to one, which gets a
 * plain sentence instead of a page of failed reads.
 */
export function PartGate({ part, children }: PartGateProps) {
  const capability = useTransactionalCapabilities()[part];
  if (capability === "checking") {
    return (
      <div className="flex flex-col gap-2" aria-hidden="true">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    );
  }
  if (capability === "missing") {
    return (
      <Notice title={`${NAMES[part]} aren't available here yet`}>
        This workspace&apos;s API doesn&apos;t serve them yet. They appear on
        their own once it does; nothing needs turning on.
      </Notice>
    );
  }
  return <>{children}</>;
}
