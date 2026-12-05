"use client";

import { TextField } from "./panel-ui";
import { PickField } from "./pick-field";
import { WEBHOOK_METHODS } from "@/automation/constants/builder";
import type { StepPanelModel } from "@/automation/types/builder";
import { asString } from "@/automation/utils/coerce";

export interface WebhookSectionProps {
  model: StepPanelModel;
}

/** The webhook step: the URL and the HTTP method. */
export function WebhookSection({ model }: WebhookSectionProps) {
  const { data } = model.step.selection;
  const update = model.step.updateSelectedNodeData;
  return (
    <>
      <TextField
        label="URL"
        type="url"
        value={asString(data.url)}
        onChange={(url) => update({ url })}
        placeholder="https://api.your-app.com/hooks/automation"
      />
      <PickField
        label="Method"
        value={asString(data.method) || "POST"}
        options={WEBHOOK_METHODS}
        onChange={(method) => update({ method })}
        hint="We send the contact and the step as JSON."
      />
    </>
  );
}
