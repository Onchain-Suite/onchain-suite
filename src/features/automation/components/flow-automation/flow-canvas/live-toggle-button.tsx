"use client";

import {
  PauseIcon as PauseGlyph,
  PlayIcon as PlayGlyph,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { SaveBlockedReason } from "@/presend/client";

const PauseIcon = hugeicon(PauseGlyph, "PauseIcon");
const PlayIcon = hugeicon(PlayGlyph, "PlayIcon");

interface LiveToggleButtonProps {
  live: boolean;
  toggling: boolean;
  onPause: () => void;
  onTurnOn: () => void;
  /** Set while the email editor refuses a save; Turn on waits. */
  saveBlockedReason?: string | null;
}

/** Pause a live automation, or turn a stopped one on. */
export function LiveToggleButton({
  live,
  toggling,
  onPause,
  onTurnOn,
  saveBlockedReason,
}: LiveToggleButtonProps) {
  if (live) {
    return (
      <Button variant="outline" size="sm" onClick={onPause} disabled={toggling}>
        <PauseIcon aria-hidden="true" />
        Pause
      </Button>
    );
  }
  return (
    <SaveBlockedReason reason={saveBlockedReason}>
      <Button
        variant="outline"
        size="sm"
        onClick={onTurnOn}
        disabled={toggling || Boolean(saveBlockedReason)}
      >
        <PlayIcon aria-hidden="true" />
        Turn on
      </Button>
    </SaveBlockedReason>
  );
}
