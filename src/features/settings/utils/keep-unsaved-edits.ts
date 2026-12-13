/**
 * Field-by-field merge for a draft whose source record just changed (a save
 * wrote it back, a refetch brought a new copy). A field the user has not
 * touched (it still equals what the previous source seeded) follows the new
 * source; a field they edited keeps their text. So a refetch, a seed rotation
 * or a save never throws away edits made elsewhere in the same form.
 */
export function keepUnsavedEdits<Draft extends object>(
  draft: Draft,
  previousSeed: Draft,
  nextSeed: Draft
): Draft {
  const merged = { ...nextSeed };
  for (const key of Object.keys(nextSeed) as Array<keyof Draft>) {
    if (!sameValue(draft[key], previousSeed[key])) merged[key] = draft[key];
  }
  return merged;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => item === b[i]);
  }
  return a === b;
}
