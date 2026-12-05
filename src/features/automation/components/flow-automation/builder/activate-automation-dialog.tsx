"use client";

import { FlashIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import { SendConfirmDialog } from "@/components/common/send-confirm-dialog";

import {
  type BuilderIssue,
  summarizeIssues,
} from "@/automation/utils/builder-issues";

const BoltIcon = hugeicon(FlashIcon, "BoltIcon");

export interface ActivateAutomationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  stepCount: number;
  /** The blocking issues, the same list the issues panel shows. */
  errorIssues: BuilderIssue[];
  confirming: boolean;
  confirmDisabled: boolean;
  onConfirm: () => void;
}

/** Guard before an automation goes live and starts enrolling contacts. */
export const ActivateAutomationDialog = memo(function ActivateAutomationDialog({
  open,
  onOpenChange,
  name,
  stepCount,
  errorIssues,
  confirming,
  confirmDisabled,
  onConfirm,
}: ActivateAutomationDialogProps) {
  return (
    <SendConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={BoltIcon}
      title="Turn this automation on?"
      description="It will start enrolling contacts that match its trigger."
      details={[
        {
          label: "Automation",
          value: name.trim() || "Untitled automation",
        },
        {
          label: "Steps",
          value: `${stepCount} ${stepCount === 1 ? "step" : "steps"}`,
        },
      ]}
      note={
        // Same list the issues panel shows, so the dialog never says
        // "something's wrong" without naming it.
        errorIssues.length > 0
          ? `Fix ${errorIssues.length} ${errorIssues.length === 1 ? "issue" : "issues"} first - ${summarizeIssues(errorIssues, 3)}`
          : undefined
      }
      confirmLabel="Turn on"
      confirmingLabel="Turning on…"
      confirming={confirming}
      confirmDisabled={confirmDisabled}
      onConfirm={onConfirm}
    />
  );
});
