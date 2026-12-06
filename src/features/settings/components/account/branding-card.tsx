"use client";

import { PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { apiClient } from "@/lib/api-client";

import ColorPicker from "../color-picker";
import LogoUpload from "../logo-upload";
import { DefinitionGrid, SettingsCard } from "../settings-card";
import { accountKeys, accountQueries } from "@/settings/account.queries";

const PencilSquareIcon = hugeicon(PencilEdit02Icon, "PencilSquareIcon");

/** Fallback accent when the org hasn't set a brand colour. */
const DEFAULT_ACCENT = "#FF6828";

export function BrandingCard() {
  const { organizationId, orgHeaders } = useAccountOrg();
  const queryClient = useQueryClient();
  const [logoModalOpen, setLogoModalOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);

  const brandingQuery = useQuery({
    ...accountQueries.branding(organizationId),
    retry: false,
  });

  const logoUrl = brandingQuery.data?.logoUrl ?? null;
  const accent = brandingQuery.data?.accent ?? DEFAULT_ACCENT;

  const accentMutation = useMutation({
    mutationFn: (brandColor: string) =>
      apiClient.put(
        "/organization/branding/colors",
        { brandColor },
        { headers: orgHeaders }
      ),
    onSuccess: () => {
      toast.success("Accent colour updated");
      queryClient.invalidateQueries({
        queryKey: accountKeys.branding(organizationId),
      });
    },
    onError: (e: unknown) =>
      toast.error(
        e instanceof Error ? e.message : "Couldn't update the accent colour"
      ),
  });

  return (
    <SettingsCard
      title="Branding"
      description="Appearance across emails and pushes"
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLogoModalOpen(true)}
          disabled={!organizationId}
        >
          <PencilSquareIcon aria-hidden="true" className="mr-1.5 h-4 w-4" />
          Edit logo
        </Button>
      }
    >
      <DefinitionGrid
        items={[
          {
            label: "Logo",
            value: logoUrl ? (
              <span className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl}
                  alt="Organization logo"
                  className="h-6 w-6 rounded object-contain"
                />
                Custom logo
              </span>
            ) : (
              "Onchain Suite mark"
            ),
          },
          {
            label: "Accent colour",
            value: (
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setColorOpen(true)}
                  disabled={!organizationId || accentMutation.isPending}
                  aria-label="Edit accent colour"
                  className="h-4 w-4 shrink-0 rounded ring-1 ring-border transition-transform hover:scale-110 disabled:cursor-not-allowed"
                  style={{ backgroundColor: accent }}
                />
                <span className="font-mono uppercase">{accent}</span>
                <button
                  type="button"
                  onClick={() => setColorOpen(true)}
                  disabled={!organizationId || accentMutation.isPending}
                  className="text-xs font-medium text-link hover:underline disabled:opacity-60"
                >
                  {accentMutation.isPending ? "Saving…" : "Edit"}
                </button>
              </span>
            ),
          },
        ]}
      />

      <LogoUpload
        showLogoUploadModal={logoModalOpen}
        setShowLogoUploadModal={setLogoModalOpen}
        logoUploadType="primary"
        onUploaded={() =>
          queryClient.invalidateQueries({
            queryKey: accountKeys.branding(organizationId),
          })
        }
      />

      <ColorPicker
        open={colorOpen}
        onOpenChange={setColorOpen}
        type="primary"
        defaultColor={accent}
        onColorChange={(color) => accentMutation.mutate(color)}
      />
    </SettingsCard>
  );
}

export default BrandingCard;
