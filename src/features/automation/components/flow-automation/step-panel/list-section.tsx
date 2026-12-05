"use client";

import { ListStepFields } from "./audience-step-fields";
import type { StepPanelModel } from "@/automation/types/builder";
import { ensureOption } from "@/automation/utils/builder-options";
import { asString } from "@/automation/utils/coerce";

export interface ListSectionProps {
  model: StepPanelModel;
}

/** The add to / remove from list step. */
export function ListSection({ model }: ListSectionProps) {
  const { pickers, mutations } = model;
  const { selection, updateSelectedNodeData } = model.step;
  const { data } = selection;
  const value = asString(data.listId) || asString(data.listName);
  return (
    <ListStepFields
      value={value}
      options={ensureOption(
        pickers.segmentOptions,
        value,
        asString(data.listName) || undefined
      )}
      loading={pickers.segmentsLoading}
      removing={selection.isRemoveFromList}
      creating={mutations.createListMutation.isPending}
      onChange={(next) => {
        const picked = pickers.segmentOptions.find((o) => o.value === next);
        updateSelectedNodeData({
          listId: next,
          listName: picked?.label ?? next,
        });
      }}
      onCreate={(name) => mutations.createListMutation.mutate(name)}
    />
  );
}
