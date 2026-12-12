import { useState } from "react";

interface SeededDraftState<Source, Draft> {
  source: Source | undefined;
  draft: Draft;
}

export interface SeededDraft<Source, Draft> {
  draft: Draft;
  setDraft: (update: (current: Draft) => Draft) => void;
  /** Throw the edits away and take the source's values again. */
  reset: () => void;
  /** The source the draft was last seeded from. */
  source: Source | undefined;
}

/**
 * An editable draft that starts from `seed(source)` and re-seeds whenever
 * `source` changes identity (a save writes the saved record back into the
 * cache, a refetch brings a new one). Until a source exists the draft is
 * `empty`; once one has been seen, a source that goes away again leaves the
 * draft as it was. Derived during render, so there is no frame showing the
 * stale draft against the new source, and no effect.
 *
 * By default a new source replaces the whole draft. Pass `merge` to combine
 * the current draft with the new seed instead (see `keepUnsavedEdits`), so
 * unsaved edits survive a refetch.
 */
export function useSeededDraft<Source, Draft>(
  source: Source | undefined,
  seed: (source: Source) => Draft,
  empty: Draft,
  merge?: (draft: Draft, previousSeed: Draft, nextSeed: Draft) => Draft
): SeededDraft<Source, Draft> {
  const [state, setState] = useState<SeededDraftState<Source, Draft>>({
    source: undefined,
    draft: empty,
  });

  let current = state;
  if (source !== undefined && source !== state.source) {
    const next = seed(source);
    current = {
      source,
      draft:
        merge && state.source !== undefined
          ? merge(state.draft, seed(state.source), next)
          : next,
    };
    setState(current);
  }

  return {
    draft: current.draft,
    source: current.source,
    setDraft: (update) =>
      setState((prev) => ({ ...prev, draft: update(prev.draft) })),
    reset: () =>
      setState((prev) =>
        prev.source === undefined ? prev : { ...prev, draft: seed(prev.source) }
      ),
  };
}
