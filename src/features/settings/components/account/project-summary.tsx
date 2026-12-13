import { MissingValue } from "./form-parts/missing-value";
import { DefinitionGrid } from "@/settings/components/settings-card";
import type { ProjectSettingsFormData } from "@/settings/types/project-settings";
import { projectSummary } from "@/settings/utils/project-form";

interface ProjectSummaryProps {
  settings: ProjectSettingsFormData | undefined;
  chainLabel: (slug: string) => string;
}

const DASH = (
  <span className="text-muted-foreground">
    <MissingValue />
  </span>
);

/** The read-only project details; a missing value shows as "-". */
export function ProjectSummary({ settings, chainLabel }: ProjectSummaryProps) {
  const summary = projectSummary(settings, chainLabel);
  return (
    <DefinitionGrid
      items={[
        { label: "Project / protocol name", value: summary.name ?? DASH },
        { label: "Token ticker", value: summary.tokenTicker ?? DASH },
        { label: "Primary chains", value: summary.primaryChains ?? DASH },
        { label: "Billing email", value: summary.email ?? DASH },
        { label: "Billing address", value: summary.address ?? DASH },
      ]}
    />
  );
}
