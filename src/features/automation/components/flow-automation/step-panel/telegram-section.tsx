"use client";

import { TextField } from "./panel-ui";
import type { StepPanelModel } from "@/automation/types/builder";
import { asString } from "@/automation/utils/coerce";

export interface TelegramSectionProps {
  model: StepPanelModel;
}

/** The Telegram step: the message sent to the contact. */
export function TelegramSection({ model }: TelegramSectionProps) {
  const { data } = model.step.selection;
  return (
    <TextField
      label="Message"
      multiline
      value={asString(data.text)}
      onChange={(text) => model.step.updateSelectedNodeData({ text })}
      placeholder="Your rewards are ready. Claim them in the app."
      hint="Sent to the contact on Telegram."
    />
  );
}
