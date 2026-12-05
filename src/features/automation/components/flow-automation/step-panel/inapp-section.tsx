"use client";

import { TextField } from "./panel-ui";
import type { StepPanelModel } from "@/automation/types/builder";
import { asString } from "@/automation/utils/coerce";

export interface InappSectionProps {
  model: StepPanelModel;
}

/** The in-app push step: title, message, and where tapping it opens. */
export function InappSection({ model }: InappSectionProps) {
  const { data } = model.step.selection;
  const update = model.step.updateSelectedNodeData;
  return (
    <>
      <TextField
        label="Title"
        value={asString(data.title)}
        onChange={(title) => update({ title })}
        placeholder="Your rewards are ready"
      />
      <TextField
        label="Message"
        multiline
        value={asString(data.body)}
        onChange={(body) => update({ body })}
        placeholder="What should the push say?"
      />
      <TextField
        label="Opens"
        optional
        value={asString(data.url)}
        onChange={(url) => update({ url })}
        placeholder="/app/rewards"
        hint="Shows the next time they open your app. Tapping it opens this page."
      />
    </>
  );
}
