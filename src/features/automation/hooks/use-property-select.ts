import {
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import { OPEN_KEYS } from "@/automation/constants/property-select";
import type { PropertySelectOption } from "@/automation/types/property-select";
import {
  initialActiveIndex,
  navigatedIndex,
} from "@/automation/utils/property-select";

interface UsePropertySelectParams {
  value: string;
  options: PropertySelectOption[];
  onChange: (value: string) => void;
  disabled: boolean;
}

interface UsePropertySelectResult {
  open: boolean;
  /** Highlighted option; -1 while closed. */
  activeIndex: number;
  selected: PropertySelectOption | null;
  listId: string;
  rootRef: RefObject<HTMLDivElement | null>;
  listRef: RefObject<HTMLUListElement | null>;
  toggle: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
  commit: (idx: number) => void;
  setActive: (idx: number) => void;
}

/** State, keyboard handling and outside-click for the themed select. */
export function usePropertySelect({
  value,
  options,
  onChange,
  disabled,
}: UsePropertySelectParams): UsePropertySelectResult {
  const [open, setOpen] = useState(false);
  // The user's own highlight (arrows, hover); until then it follows the value.
  const [moved, setMoved] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value) ?? null;
  const activeIndex = open ? (moved ?? initialActiveIndex(options, value)) : -1;

  const close = useCallback(() => {
    setOpen(false);
    setMoved(null);
  }, []);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, close]);

  // Keep the active option scrolled into view.
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const node = listRef.current?.children[activeIndex] as
      HTMLElement | undefined;
    node?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const commit = useStableCallback((idx: number) => {
    const opt = options[idx];
    if (!opt) return;
    onChange(opt.value);
    close();
  });

  const setActive = useStableCallback((idx: number) => setMoved(idx));

  const toggle = () => {
    if (disabled) return;
    if (open) close();
    else setOpen(true);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (OPEN_KEYS.includes(e.key)) {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      commit(activeIndex);
    } else {
      const next = navigatedIndex(e.key, activeIndex, options.length);
      if (next === null) return;
      e.preventDefault();
      setMoved(next);
    }
  };

  return {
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
  };
}
