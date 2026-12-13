"use client";

import { PencilEdit02Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import ColorPicker from "../color-picker";
import LogoUpload from "../logo-upload";
import { DefinitionGrid, SettingsCard } from "../settings-card";
import { BrandingAccentValue } from "./branding-accent-value";
import { BrandingLogoValue } from "./branding-logo-value";
import { useBrandingCard } from "@/settings/hooks/use-branding-card";

const PencilSquareIcon = hugeicon(PencilEdit02Icon, "PencilSquareIcon");

export function BrandingCard() {
  const b = useBrandingCard();

  return (
    <SettingsCard
      title="Branding"
      description="Appearance across emails and pushes"
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={() => b.setLogoModalOpen(true)}
          disabled={!b.hasOrg}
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
            value: <BrandingLogoValue logoUrl={b.logoUrl} />,
          },
          {
            label: "Accent colour",
            value: (
              <BrandingAccentValue
                accent={b.accent}
                disabled={!b.hasOrg || b.isSavingAccent}
                saving={b.isSavingAccent}
                onEdit={b.openColorPicker}
              />
            ),
          },
        ]}
      />

      <LogoUpload
        showLogoUploadModal={b.logoModalOpen}
        setShowLogoUploadModal={b.setLogoModalOpen}
        logoUploadType="primary"
        onUploaded={b.refreshBranding}
      />

      <ColorPicker
        open={b.colorOpen}
        onOpenChange={b.setColorOpen}
        type="primary"
        defaultColor={b.accent}
        onColorChange={b.saveAccent}
      />
    </SettingsCard>
  );
}

export default BrandingCard;
