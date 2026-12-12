import {
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type { StepMenuGroup, StepMenuItem } from "@/automation/types/step-menu";
import {
  filterGroups,
  groupStarts,
  isInPage,
  navigatedAt,
  type PageModel,
  pageModel,
  pageStartIndex,
  showColumns,
} from "@/automation/utils/step-menu";

interface UseStepMenuParams {
  groups: StepMenuGroup[];
  paginate: boolean;
  onPick: (id: string) => void;
}

interface UseStepMenuResult {
  q: string;
  setQuery: (q: string) => void;
  listId: string;
  inputRef: RefObject<HTMLInputElement | null>;
  /** Groups left after the search. */
  shown: StepMenuGroup[];
  /** Flat index of each shown group's first option. */
  starts: number[];
  total: number;
  at: number;
  setAt: (n: number) => void;
  pages: PageModel;
  columns: boolean;
  inPage: (n: number) => boolean;
  pick: (item: StepMenuItem) => void;
  toPage: (p: number) => void;
  onKeyDown: (e: KeyboardEvent) => void;
}

/** Search, highlight, paging and keyboard handling for the step pickers. */
export function useStepMenu({
  groups,
  paginate,
  onPick,
}: UseStepMenuParams): UseStepMenuResult {
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const { shown, flat, starts } = useMemo(() => {
    const shown = filterGroups(groups, q);
    return {
      shown,
      flat: shown.flatMap((g) => g.items),
      starts: groupStarts(shown),
    };
  }, [groups, q]);
  const pages = pageModel(paginate, flat.length, at);
  const columns = showColumns(groups, pages.paged);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);
  // The highlighted option stays in view as the arrows move it.
  useEffect(() => {
    document
      .getElementById(`${listId}-${at}`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [at, listId]);

  const pick = useStableCallback((item: StepMenuItem | undefined) => {
    if (item && !item.disabledReason) onPick(item.id);
  });

  const setQuery = (next: string) => {
    setQ(next);
    setAt(0);
  };

  const toPage = (p: number) => setAt(pageStartIndex(p, pages.pageCount));

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      pick(flat[at]);
      return;
    }
    const next = navigatedAt(e.key, {
      at,
      flatLength: flat.length,
      pages,
      columns,
      starts,
      sizes: shown.map((g) => g.items.length),
    });
    if (next === null) return;
    e.preventDefault();
    setAt(next);
  };

  return {
    q,
    setQuery,
    listId,
    inputRef,
    shown,
    starts,
    total: flat.length,
    at,
    setAt,
    pages,
    columns,
    inPage: (n) => isInPage(pages, n),
    pick,
    toPage,
    onKeyDown,
  };
}
