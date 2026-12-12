"use client";

import {
  MinimizeIcon,
  MinusSignIcon,
  PlusSignIcon,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

const ArrowsPointingInIcon = hugeicon(MinimizeIcon, "ArrowsPointingInIcon");
const MinusIcon = hugeicon(MinusSignIcon, "MinusIcon");
const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

interface ZoomControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  onFit: () => void;
}

/** Zoom out, reset (showing the percentage), zoom in and fit-to-screen. */
export function ZoomControls({
  zoom,
  onZoomIn,
  onZoomOut,
  onReset,
  onFit,
}: ZoomControlsProps) {
  return (
    <div className="ab-zoom" role="group" aria-label="Zoom">
      <button type="button" aria-label="Zoom out" onClick={onZoomOut}>
        <MinusIcon aria-hidden="true" />
      </button>
      <button type="button" aria-label="Reset zoom" onClick={onReset}>
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" aria-label="Zoom in" onClick={onZoomIn}>
        <PlusIcon aria-hidden="true" />
      </button>
      <button type="button" aria-label="Fit to screen" onClick={onFit}>
        <ArrowsPointingInIcon aria-hidden="true" />
      </button>
    </div>
  );
}
