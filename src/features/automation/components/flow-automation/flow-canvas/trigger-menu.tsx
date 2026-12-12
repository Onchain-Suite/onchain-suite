"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { StepMenu } from "./step-menu";
import { TRIGGER_MENU_KEY } from "@/automation/constants/flow-canvas";
import { useFlowCanvasContext } from "@/automation/hooks/use-flow-canvas-context";
import {
  useIsCanvasMenuOpen,
  useSetCanvasMenu,
} from "@/automation/stores/canvas-menu-store";

const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

interface TriggerMenuProps {
  /** The prominent first-trigger button, versus the small "another" one. */
  big?: boolean;
}

/** The "Add a way in" button and its paginated trigger picker. */
export function TriggerMenu({ big = false }: TriggerMenuProps) {
  const { triggerGroups, onAddTrigger } = useFlowCanvasContext();
  const open = useIsCanvasMenuOpen(TRIGGER_MENU_KEY);
  const setMenuAt = useSetCanvasMenu();
  return (
    <Popover
      open={open}
      onOpenChange={(o) => setMenuAt(o ? TRIGGER_MENU_KEY : null)}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={big ? "ab-addentry ab-addentry--big" : "ab-addentry"}
        >
          <PlusIcon aria-hidden="true" className="h-3.5 w-3.5" />
          {big ? "Add a way in" : "Add another way in"}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        className="ab-menu w-[min(680px,calc(100vw-32px))]"
      >
        <StepMenu
          title="Add a way in"
          placeholder="Search ways in"
          groups={triggerGroups}
          paginate
          onPick={(type) => {
            setMenuAt(null);
            onAddTrigger(type);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
