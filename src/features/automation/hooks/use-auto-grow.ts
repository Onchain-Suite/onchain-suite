import { type RefObject, useCallback, useEffect, useRef } from "react";

import { growHeight } from "@/automation/utils/auto-grow";

interface UseAutoGrowParams {
  value: unknown;
  minHeight: number;
  maxHeight: number;
}

interface UseAutoGrowResult {
  ref: RefObject<HTMLTextAreaElement | null>;
  /** Re-measure now; also wired to the textarea's input event. */
  resize: () => void;
}

/** Sizes a textarea to its content on mount, on value change and on input. */
export function useAutoGrow({
  value,
  minHeight,
  maxHeight,
}: UseAutoGrowParams): UseAutoGrowResult {
  const ref = useRef<HTMLTextAreaElement>(null);

  const resize = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const grown = growHeight(el.scrollHeight, minHeight, maxHeight);
    el.style.height = `${grown.height}px`;
    el.style.overflowY = grown.overflowY;
  }, [minHeight, maxHeight]);

  // Measuring the DOM after the value paints is a sync with the outside world.
  useEffect(() => {
    resize();
  }, [value, resize]);

  return { ref, resize };
}
