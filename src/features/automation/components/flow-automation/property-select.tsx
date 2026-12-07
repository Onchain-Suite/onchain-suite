"use client";

import { UnfoldMoreIcon } from "@hugeicons/core-free-icons";
import { AnimatePresence, motion } from "motion/react";

import { hugeicon } from "@/components/common";

import { PropertySelectOptionRow } from "./property-select-option";
import { usePropertySelect } from "@/automation/hooks/use-property-select";
import type { PropertySelectOption } from "@/automation/types/property-select";
import { optionKey } from "@/automation/utils/property-select";

const ChevronUpDownIcon = hugeicon(UnfoldMoreIcon, "ChevronUpDownIcon");

export {
  PROPERTY_HINT_CLASS,
  PROPERTY_INPUT_CLASS,
  PROPERTY_LABEL_CLASS,
} from "@/automation/constants/property-select";
export type { PropertySelectOption } from "@/automation/types/property-select";

interface PropertySelectProps {
  value: string;
  options: PropertySelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Themed, animated single-select used across the automation Properties panel.
 * Replaces native <select> so the menu can be styled and animated. Fully
 * keyboard accessible (Enter/Space/ArrowUp/ArrowDown/Escape/Home/End) and closes
 * on outside click. Colors derive from semantic tokens so light + dark both work.
 */
export function PropertySelect({
  value,
  options,
  onChange,
  placeholder = "Select…",
  disabled = false,
  className = "",
}: PropertySelectProps) {
  const {
    open,
    activeIndex,
    selected,
    listId,
    rootRef,
    listRef,
    toggle,
    onKeyDown,
    commit,
    setActive,
  } = usePropertySelect({ value, options, onChange, disabled });

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={toggle}
        onKeyDown={onKeyDown}
        className="abp-select"
      >
        <span
          className={`truncate ${
            selected ? "text-foreground" : "text-muted-foreground"
          }`}
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronUpDownIcon
          aria-hidden="true"
          className={open ? "text-primary" : undefined}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={listRef}
            id={listId}
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
            className="scrollbar-sleek absolute z-50 mt-1.5 max-h-60 w-full overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-lg"
          >
            {options.length === 0 ? (
              <li className="px-3 py-2 text-xs text-muted-foreground">
                No options
              </li>
            ) : (
              options.map((opt, idx) => (
                <PropertySelectOptionRow
                  key={optionKey(opt)}
                  option={opt}
                  index={idx}
                  selected={opt.value === value}
                  active={idx === activeIndex}
                  onHover={setActive}
                  onCommit={commit}
                />
              ))
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export default PropertySelect;
