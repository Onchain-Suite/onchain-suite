"use client";

import type { Editor } from "@tiptap/react";
import { useMemo } from "react";

import { useContactFields } from "@/features/audience/hooks/use-contact-fields";
import { personMergeTag } from "@/features/email-editor/data/merge-tags";
import { insertTag } from "@/features/email-editor/editor/extensions";

/**
 * The workspace's contact fields as `{{ person.<key> }}` tags. Hidden on a
 * backend without contact fields (404) and for a workspace with none.
 */
export function ContactFieldTags({ editor }: { editor: Editor }) {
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
      <span className="eed-lbl">Contact fields</span>
      <div className="eed-tags">
        {tags.map((t) => (
          <button
            key={t.key}
            type="button"
            className="eed-tagbtn"
            title={`{{ ${t.key} }}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insertTag(editor, t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="eed-hint">
        A field someone has no value for prints blank. Set what to show instead
        in Preview, or type it in the tag:{" "}
        <code>{`{{ ${first.key} | default:'a few' }}`}</code>
      </p>
    </>
  );
}
