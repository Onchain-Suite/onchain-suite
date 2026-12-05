"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";
import { isOrganizationConfirmed } from "@/lib/utils";

import { organizationQueries } from "@/shared/services/organization.service";

export function OrganizationStatusBanner() {
  const { data: session } = authClient.useSession();
  const activeOrganizationId = session?.session?.activeOrganizationId ?? null;
  const confirmed = isOrganizationConfirmed(activeOrganizationId);

  const { data, error, isLoading } = useQuery({
    ...organizationQueries.summary(),
    enabled: confirmed,
  });

  const hasShownToast = useRef(false);

  useEffect(() => {
    if (isLoading || error || !data) return;

    // Assuming 'active' or 'paid' means the account is in good standing
    // Also handle missing status to avoid showing warning for undefined states
    const status =
      typeof data.status === "string" ? data.status.toLowerCase() : "";
    const isActive =
      status.length === 0 || ["active", "paid", "trial"].includes(status);

    if (!isActive && !hasShownToast.current) {
      toast.error(
        `Your organization account is currently ${
          typeof data.status === "string" && data.status.length > 0
            ? data.status
            : "inactive"
        }. Please contact support or update your billing information.`,
        { duration: 6000 }
      );
      hasShownToast.current = true;
    }
  }, [data, error, isLoading]);

  return null;
}
