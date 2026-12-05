"use client";

import { PickField } from "./pick-field";
import type { StepPanelModel } from "@/automation/types/builder";
import { ensureOption } from "@/automation/utils/builder-options";
import type { TriggerResource } from "@/automation/utils/builder-selection";
import { asString } from "@/automation/utils/coerce";

export interface TriggerResourceFieldProps {
  model: StepPanelModel;
  resource: TriggerResource;
}

/**
 * Off-chain triggers that are really "which <resource>?" get a dropdown of the
 * existing lists / tags / campaigns / forms instead of the generic schema's
 * free-text field.
 */
export function TriggerResourceField({
  model,
  resource,
}: TriggerResourceFieldProps) {
  const { pickers } = model;
  const { data } = model.step.selection;
  const update = model.step.updateSelectedNodeData;

  if (resource === "list") {
    const value = asString(data.listId) || asString(data.segmentId);
    return (
      <PickField
        label="List"
        value={value}
        options={ensureOption(
          pickers.segmentOptions,
          value,
          asString(data.listName) || undefined
        )}
        onChange={(next) => {
          const picked = pickers.segmentOptions.find((o) => o.value === next);
          update({
            listId: next,
            segmentId: next,
            listName: picked?.label ?? next,
          });
        }}
        placeholder={
          pickers.segmentsLoading ? "Loading lists…" : "Choose a list"
        }
        hint="Starts when a contact joins this list."
      />
    );
  }

  if (resource === "tag") {
    return (
      <PickField
        label="Tag"
        value={asString(data.tag)}
        options={ensureOption(pickers.tagOptions, asString(data.tag))}
        onChange={(next) => update({ tag: next })}
        placeholder={pickers.tagsLoading ? "Loading tags…" : "Choose a tag"}
        hint="Starts when this tag is added to a contact."
      />
    );
  }

  if (resource === "campaign") {
    return (
      <PickField
        label="Campaign"
        value={asString(data.campaignId)}
        options={ensureOption(
          pickers.campaignOptions,
          asString(data.campaignId),
          asString(data.campaignName) || undefined
        )}
        onChange={(next) => {
          const picked = pickers.campaignOptions.find((o) => o.value === next);
          update({ campaignId: next, campaignName: picked?.label ?? next });
        }}
        placeholder={
          pickers.campaignsLoading ? "Loading campaigns…" : "Choose a campaign"
        }
        hint="Starts on this campaign's email activity."
      />
    );
  }

  return (
    <PickField
      label="Form"
      value={asString(data.formId)}
      options={ensureOption(
        pickers.formOptions,
        asString(data.formId),
        asString(data.formName) || undefined
      )}
      onChange={(next) => {
        const picked = pickers.formOptions.find((o) => o.value === next);
        update({ formId: next, formName: picked?.label ?? next });
      }}
      placeholder={
        pickers.formsLoading
          ? "Loading forms…"
          : pickers.formOptions.length === 0
            ? "No forms yet"
            : "Choose a form"
      }
      hint="Starts when a contact completes this form."
    />
  );
}
