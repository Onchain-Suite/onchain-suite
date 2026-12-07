"use client";

import {
  ArrowLeft01Icon,
  InformationCircleIcon as InformationCircleGlyph,
  ShieldCheckIcon as ShieldCheckGlyph,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { BuilderNameInput } from "./builder-name-input";
import { BuilderSaveStatus } from "./builder-save-status";
import { BuilderViewTabs } from "./builder-view-tabs";
import { LiveToggleButton } from "./live-toggle-button";
import { PublishButton } from "./publish-button";
import { SaveDraftButton } from "./save-draft-button";
import type {
  BuilderSaveState,
  BuilderTab,
} from "@/automation/types/builder-bar";
import { badgeFor } from "@/automation/utils/builder-bar";

const ArrowLeftIcon = hugeicon(ArrowLeft01Icon, "ArrowLeftIcon");
const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const InformationCircleIcon = hugeicon(
  InformationCircleGlyph,
  "InformationCircleIcon"
);
const ShieldCheckIcon = hugeicon(ShieldCheckGlyph, "ShieldCheckIcon");

export type { BuilderTab } from "@/automation/types/builder-bar";

interface BuilderBarProps {
  name: string;
  status: string;
  isNew: boolean;
  tab: BuilderTab;
  /** Steps still to finish before it can go live; 0 when ready. */
  todo: number;
  issuesOpen: boolean;
  hasSteps: boolean;
  saveState: BuilderSaveState;
  checking: boolean;
  saving: boolean;
  publishing: boolean;
  toggling: boolean;
  onName: (name: string) => void;
  onNameCommit: () => void;
  onTab: (tab: BuilderTab) => void;
  onToggleIssues: () => void;
  onCheck: () => void;
  onSave: () => void;
  onPublish: () => void;
  onPause: () => void;
  onTurnOn: () => void;
  /**
   * Set while the email editor reports a refused save: going live would ship
   * the previous design, so Publish and Turn on wait, and this says why.
   */
  saveBlockedReason?: string | null;
}

/**
 * The builder's one-row bar, as in the reference Loop builder: back, the name
 * (edited in place), where it stands, then the view tabs and the actions.
 * Edits save themselves, so "Save draft" only appears before the first save.
 */
export function BuilderBar(p: BuilderBarProps) {
  const badge = badgeFor(p.status);
  return (
    <div className="ab-bar">
      <Link href="/automations" className="ab-back">
        <ArrowLeftIcon aria-hidden="true" className="h-4 w-4" />
        Loops
      </Link>
      <span className="ab-sep" />
      <BuilderNameInput
        name={p.name}
        onName={p.onName}
        onNameCommit={p.onNameCommit}
      />
      <span className={`ab-badge ${badge.cls}`}>{badge.text}</span>
      {!p.isNew && p.saveState !== "idle" && (
        <BuilderSaveStatus saveState={p.saveState} />
      )}
      <span className="ab-spacer" />
      <BuilderViewTabs tab={p.tab} onTab={p.onTab} />
      {p.hasSteps && !p.isNew && (
        <Button
          variant="outline"
          size="sm"
          onClick={p.onCheck}
          disabled={p.checking}
        >
          <ShieldCheckIcon
            aria-hidden="true"
            className={p.checking ? "animate-pulse" : ""}
          />
          {p.checking ? "Checking…" : "Check flow"}
        </Button>
      )}
      {p.todo > 0 ? (
        <button
          type="button"
          className="ab-todos"
          aria-expanded={p.issuesOpen}
          onClick={p.onToggleIssues}
        >
          <InformationCircleIcon aria-hidden="true" className="h-3.5 w-3.5" />
          {p.todo} to finish
        </button>
      ) : p.hasSteps ? (
        <span className="ab-ready">
          <CheckIcon aria-hidden="true" className="h-3.5 w-3.5" />
          Ready
        </span>
      ) : null}
      {p.isNew ? (
        <SaveDraftButton saving={p.saving} onSave={p.onSave} />
      ) : (
        <LiveToggleButton
          live={p.status === "active"}
          toggling={p.toggling}
          onPause={p.onPause}
          onTurnOn={p.onTurnOn}
          saveBlockedReason={p.saveBlockedReason}
        />
      )}
      <PublishButton
        saving={p.saving}
        publishing={p.publishing}
        onPublish={p.onPublish}
        saveBlockedReason={p.saveBlockedReason}
      />
    </div>
  );
}
