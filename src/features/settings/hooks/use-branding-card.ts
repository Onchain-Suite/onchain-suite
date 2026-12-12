"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { accountKeys, accountQueries } from "@/settings/account.queries";
import { brandingService } from "@/settings/branding.service";
import {
  BRANDING_COPY,
  DEFAULT_BRAND_ACCENT,
} from "@/settings/constants/branding";
import { errorOrFallback } from "@/settings/utils/error-or-fallback";

export interface UseBrandingCardResult {
  hasOrg: boolean;
  logoUrl: string | null;
  accent: string;
  isSavingAccent: boolean;
  logoModalOpen: boolean;
  setLogoModalOpen: (open: boolean) => void;
  colorOpen: boolean;
  setColorOpen: (open: boolean) => void;
  openColorPicker: () => void;
  saveAccent: (color: string) => void;
  /** Refresh the branding after a logo upload; resolves when refetched. */
  refreshBranding: () => Promise<void>;
}

/** Branding card logic: the org's logo and accent, the two dialogs, the save. */
export function useBrandingCard(): UseBrandingCardResult {
  const { organizationId, orgHeaders } = useAccountOrg();
  const queryClient = useQueryClient();
  const [logoModalOpen, setLogoModalOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);

  const brandingQuery = useQuery({
    ...accountQueries.branding(organizationId),
    retry: false,
  });

  const refreshBranding = () =>
    queryClient.invalidateQueries({
      queryKey: accountKeys.branding(organizationId),
    });

  const accentMutation = useMutation({
    mutationFn: (brandColor: string) =>
      brandingService.updateBrandColor(brandColor, orgHeaders),
    onSuccess: () => {
      toast.success(BRANDING_COPY.accentUpdated);
      refreshBranding();
    },
    onError: (e: unknown) =>
      toast.error(errorOrFallback(e, BRANDING_COPY.accentFailed)),
  });

  return {
    hasOrg: Boolean(organizationId),
    logoUrl: brandingQuery.data?.logoUrl ?? null,
    accent: brandingQuery.data?.accent ?? DEFAULT_BRAND_ACCENT,
    isSavingAccent: accentMutation.isPending,
    logoModalOpen,
    setLogoModalOpen,
    colorOpen,
    setColorOpen,
    openColorPicker: useStableCallback(() => setColorOpen(true)),
    saveAccent: useStableCallback((color: string) =>
      accentMutation.mutate(color)
    ),
    refreshBranding,
  };
}
