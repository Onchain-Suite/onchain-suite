"use client";

import { PencilEdit02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { SettingsCard } from "../settings-card";
import { SettingsLoadError } from "./form-parts/settings-load-error";
import { ProjectChainPicker } from "./project-chain-picker";
import { ProjectEditForm } from "./project-edit-form";
import { ProjectSummary } from "./project-summary";
import { useProjectEditor } from "@/settings/hooks/use-project-editor";
import { useProjectSettingsData } from "@/settings/hooks/use-project-settings-data";
import { useSupportedChains } from "@/settings/hooks/use-supported-chains";

const SKELETON_KEYS = ["a", "b", "c", "d"] as const;

export function ProjectCard() {
  const { organizationId, settings, isLoading, isError, retry } =
    useProjectSettingsData();
  const { chains, chainLabel } = useSupportedChains();
  const editor = useProjectEditor({ organizationId, settings });

  return (
    <SettingsCard
      title="Project"
      description="Protocol identity, chains, and billing details"
      action={
        !editor.editing ? (
          <Button
            variant="outline"
            size="sm"
            onClick={editor.startEditing}
            disabled={!organizationId || isLoading || isError}
          >
            <Icon icon={PencilEdit02Icon} className="mr-1.5 h-4 w-4" />
            Edit
          </Button>
        ) : null
      }
    >
      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {SKELETON_KEYS.map((k) => (
            <div key={k} className="space-y-2">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-4 w-40" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <SettingsLoadError
          message="Couldn't load the project settings."
          onRetry={retry}
        />
      ) : editor.editing ? (
        <ProjectEditForm editor={editor}>
          <ProjectChainPicker
            chains={chains}
            chainLabel={chainLabel}
            selected={editor.form.primaryChains}
            onToggle={editor.toggleChain}
          />
        </ProjectEditForm>
      ) : (
        <ProjectSummary settings={settings} chainLabel={chainLabel} />
      )}
    </SettingsCard>
  );
}

export default ProjectCard;
