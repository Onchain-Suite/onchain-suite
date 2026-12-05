"use client";

import { TagStepFields } from "./audience-step-fields";
import type { StepPanelModel } from "@/automation/types/builder";

export interface TagSectionProps {
  model: StepPanelModel;
}

/** The add / remove tag step. */
export function TagSection({ model }: TagSectionProps) {
  const { pickers, mutations } = model;
  const { selection, updateSelectedNodeData } = model.step;
  return (
    <TagStepFields
      tags={selection.tags}
      options={pickers.tagOptions}
      loading={pickers.tagsLoading}
      removing={selection.isRemoveTag}
      creating={mutations.createTagMutation.isPending}
      onChange={(tags) => updateSelectedNodeData({ tags, tag: tags[0] ?? "" })}
      onCreate={(name) => mutations.createTagMutation.mutate(name)}
    />
  );
}
