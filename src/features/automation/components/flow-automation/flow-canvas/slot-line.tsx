"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { StepMenu } from "./step-menu";
import { useFlowCanvasContext } from "@/automation/hooks/use-flow-canvas-context";
import {
  useIsCanvasMenuOpen,
  useSetCanvasMenu,
} from "@/automation/stores/canvas-menu-store";
import { slotKey } from "@/automation/utils/flow-canvas";
import type { Slot } from "@/automation/utils/flow-tree";

const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

interface SlotLineProps {
  slots: Slot[];
  end?: boolean;
}

/** A line between two steps: the "+" to insert there, and a drop target while dragging. */
export function SlotLine({ slots, end }: SlotLineProps) {
  const { stepGroups, onInsert } = useFlowCanvasContext();
  const key = slotKey(slots);
  const open = useIsCanvasMenuOpen(key);
  const setMenuAt = useSetCanvasMenu();
  return (
    <div className="ab-slot">
      <span className="ab-line" aria-hidden="true" />
      <Popover open={open} onOpenChange={(o) => setMenuAt(o ? key : null)}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="ab-plus"
            aria-label={end ? "Add a step at the end" : "Add a step here"}
          >
            <PlusIcon aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="bottom"
          className="ab-menu w-[min(620px,calc(100vw-32px))]"
        >
          <StepMenu
            title="Add a step"
            placeholder="Search steps"
            groups={stepGroups}
            onPick={(type) => {
              setMenuAt(null);
              onInsert(slots, type);
            }}
          />
        </PopoverContent>
      </Popover>
      <span className="ab-line" aria-hidden="true" />
    </div>
  );
}
