"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type { EmailLayout, SimulatorAddresses } from "../contracts";
import { settingsQueries } from "../settings.queries";
import { type ReviewCheck, reviewTemplate } from "../utils/review";
import type { DraftFields } from "../utils/templates";
import { useTransactionalCapabilities } from "./use-capabilities";
import { useLayouts } from "./use-layouts";
import { useSenderDomains } from "@/channels/client";

export interface EditorExtras {
  /** The workspace's layouts once served (draft T3), else null. */
  layouts: EmailLayout[] | null;
  /** Simulator addresses once served (draft T6), else null. */
  simulator: SimulatorAddresses | null;
  /** The deliverability review of the draft as it stands. */
  checks: ReviewCheck[];
}

/**
 * What the editor shows beside the draft: the layouts it can pick, the
 * addresses a test can go to, and the review checklist. Each drafted part is
 * asked for only once the backend serves it.
 */
export function useEditorExtras(draft: DraftFields | null): EditorExtras {
  const { organizationId } = useAccountOrg();
  const capabilities = useTransactionalCapabilities();
  const layouts = useLayouts(capabilities.layouts === "available");
  const simulator = useQuery(
    settingsQueries.simulator(
      organizationId,
      capabilities.simulator === "available"
    )
  );
  const { domains } = useSenderDomains();
  const verifiedDomains = useMemo(
    () =>
      (domains ?? [])
        .filter((d) => d.status === "verified")
        .map((d) => d.domain),
    [domains]
  );
  const checks = useMemo(
    () => (draft ? reviewTemplate(draft, { verifiedDomains }) : []),
    [draft, verifiedDomains]
  );
  return {
    layouts: layouts.data ?? null,
    simulator: simulator.data ?? null,
    checks,
  };
}
