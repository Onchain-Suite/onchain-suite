"use client";

import type { Editor } from "@tiptap/react";
import dynamic from "next/dynamic";
import { useCallback } from "react";

import type { ImportSource } from "./insert-panel";
import {
  appRecipeFor,
  type ContentImage,
  useOauthReturn,
} from "@/integrations";

/* The dialog, its pickers and their queries load only when someone opens
   Import from Canva or Figma. */
const ContentImportDialog = dynamic(
  () => import("@/integrations/client").then((m) => m.ContentImportDialog),
  { ssr: false }
);

const isImportSource = (id: string | null): id is ImportSource =>
  id === "canva" || id === "figma";

export interface ContentImportProps {
  editor: Editor;
  source: ImportSource | null;
  onSource: (source: ImportSource | null) => void;
  /** Save the email before leaving to connect a tool. */
  onBeforeLeave?: () => Promise<boolean>;
}

/**
 * Canva and Figma imports in the editor. The dialog is owned by the
 * integrations feature; this inserts the image it returns, and reopens it on
 * the way back from connecting (the `connected` / `error` params).
 */
export function ContentImport({
  editor,
  source,
  onSource,
  onBeforeLeave,
}: ContentImportProps) {
  useOauthReturn({
    label: (id) => appRecipeFor(id)?.name ?? id,
    onReturn: (outcome) => {
      if (isImportSource(outcome.connector)) onSource(outcome.connector);
    },
  });

  const insert = useCallback(
    (image: ContentImage) => {
      if (editor.isDestroyed) return;
      editor
        .chain()
        .focus()
        .insertContent({
          type: "emailImage",
          attrs: {
            src: image.url,
            alt: image.alt,
            caption: "",
            href: "",
            width: image.width || null,
            height: image.height || null,
          },
        })
        .run();
    },
    [editor]
  );
  const close = useCallback(() => onSource(null), [onSource]);

  if (!source) return null;
  return (
    <ContentImportDialog
      source={source}
      onClose={close}
      onInsert={insert}
      onBeforeLeave={onBeforeLeave}
    />
  );
}
