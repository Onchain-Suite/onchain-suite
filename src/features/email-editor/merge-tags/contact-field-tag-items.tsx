"use client";

import { useMemo } from "react";

import { personMergeTag } from "./person-tags";
import { useContactFields } from "@/features/audience/hooks/use-contact-fields";

/**
 * The workspace's contact fields as `{{ person.<key> }}` entries in the
 * merge-tag picker. Renders nothing on a backend without contact fields
 * (404) and for a workspace that has none.
 */
export function ContactFieldTagItems({
  onPick,
}: {
  onPick: (snippet: string) => void;
}) {
  const { fields, supported } = useContactFields();
  const tags = useMemo(
    () =>
      fields.flatMap((f) => {
        const tag = personMergeTag(f.key, f.label);
        return tag ? [tag] : [];
      }),
    [fields]
  );
  if (!supported || tags.length === 0) return null;
  const [first] = tags;

  return (
    <>
      <p className="mt-1 border-t border-border px-2 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        Contact fields
      </p>
      {tags.map((tag) => (
        <button
          key={tag.key}
          type="button"
          onClick={() => onPick(`{{ ${tag.token} }}`)}
          className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-muted"
        >
          <span className="truncate text-foreground">{tag.label}</span>
          <span className="truncate font-mono text-xs text-muted-foreground">
            {tag.key}
          </span>
        </button>
      ))}
      <p className="px-2 pt-1 pb-1.5 text-xs leading-relaxed text-muted-foreground">
        A contact with no value for a field prints blank. To show something
        else, type it in the tag:{" "}
        <code className="font-mono">{`{{ ${first.key} | default: 'a few' }}`}</code>
      </p>
    </>
  );
}
