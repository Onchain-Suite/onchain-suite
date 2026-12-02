"use client";

import { useEffect, useRef, useState } from "react";

import { ContactFieldTagItems } from "./contact-field-tag-items";
import { MERGE_TAGS } from "./merge-tags";

/** Variable-tag inserter (dropdown of merge tags). */
export function VariableTagButton({
  onInsert,
}: {
  onInsert: (token: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        {"{ }"} Merge tags
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-1 max-h-64 w-56 overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-md">
          {MERGE_TAGS.map((tag) => (
            <button
              key={tag.token}
              type="button"
              onClick={() => {
                onInsert(`{{ ${tag.token} }}`);
                setOpen(false);
              }}
              className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-muted"
            >
              <span className="text-foreground">{tag.label}</span>
              <span className="font-mono text-xs text-muted-foreground">
                {tag.token}
              </span>
            </button>
          ))}
          <ContactFieldTagItems
            onPick={(snippet) => {
              onInsert(snippet);
              setOpen(false);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
