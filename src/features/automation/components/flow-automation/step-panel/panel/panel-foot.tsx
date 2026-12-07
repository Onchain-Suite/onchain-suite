"use client";

import { ChevronDownIcon, ChevronUpIcon, TrashIcon } from "./panel-icons";

export interface PanelFootProps {
  removeLabel: string;
  onRemove: () => void;
  /** Moves the step one place along its path; omitted for a trigger. */
  onMove?: (dir: -1 | 1) => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

/** The footer: move the step along its path, and remove it. */
export function PanelFoot({
  removeLabel,
  onRemove,
  onMove,
  canMoveUp = false,
  canMoveDown = false,
}: PanelFootProps) {
  return (
    <div className="abp-foot">
      {onMove && (
        <>
          <button
            type="button"
            className="abp-move"
            aria-label="Move up"
            title="Move up"
            disabled={!canMoveUp}
            onClick={() => onMove(-1)}
          >
            <ChevronUpIcon aria-hidden="true" />
          </button>
          <button
            type="button"
            className="abp-move"
            aria-label="Move down"
            title="Move down"
            disabled={!canMoveDown}
            onClick={() => onMove(1)}
          >
            <ChevronDownIcon aria-hidden="true" />
          </button>
        </>
      )}
      <button type="button" className="abp-remove" onClick={onRemove}>
        <TrashIcon aria-hidden="true" />
        {removeLabel}
      </button>
    </div>
  );
}
