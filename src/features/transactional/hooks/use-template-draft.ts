"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { EmailTemplate } from "../contracts/templates";
import { toEmailFailure } from "../emails.service";
import {
  draftErrors,
  type DraftFields,
  templateErrorCopy,
  toUpdateInput,
} from "../utils/templates";
import { useTemplateActions } from "./use-templates";

/** How long typing has to pause before the draft is saved. */
const SAVE_DELAY_MS = 800;

export type SaveState =
  | { kind: "saved" }
  | { kind: "pending" }
  | { kind: "saving" }
  | { kind: "invalid" }
  | { kind: "error"; message: string };

const fromTemplate = (t: EmailTemplate): DraftFields => ({
  name: t.name,
  alias: t.alias ?? "",
  ...t.draft,
});

/**
 * The editor's draft: what is on screen, saved to the API a moment after
 * typing stops. Drafts are what `PATCH` is for, so there is no Save button to
 * forget; published versions are untouched until Publish. A draft with an
 * error on screen is not sent, so a half-typed alias never round-trips.
 *
 * `revision` changes after each save, which is what the preview keys on: the
 * preview renders the saved draft through `validate`, the same renderer a
 * send uses.
 */
export function useTemplateDraft(template: EmailTemplate | undefined) {
  const { mutate: saveTemplate } = useTemplateActions().save;
  const [draft, setDraft] = useState<DraftFields | null>(null);
  const [state, setState] = useState<SaveState>({ kind: "saved" });
  const [revision, setRevision] = useState("");
  const loadedId = useRef<string | null>(null);
  const timer = useRef<number | null>(null);
  // The edit a save in flight carries; a newer edit schedules another.
  const generation = useRef(0);

  // Take the server's draft once per template. Later refetches (after a
  // publish) must not overwrite what is being typed.
  useEffect(() => {
    if (!template || loadedId.current === template.id) return;
    loadedId.current = template.id;
    setDraft(fromTemplate(template));
    setRevision(template.updated_at);
    setState({ kind: "saved" });
  }, [template]);

  const errors = useMemo(() => (draft ? draftErrors(draft) : {}), [draft]);

  const flush = useCallback(
    (next: DraftFields) => {
      if (!template) return;
      if (Object.keys(draftErrors(next)).length > 0) {
        setState({ kind: "invalid" });
        return;
      }
      const mine = ++generation.current;
      setState({ kind: "saving" });
      saveTemplate(
        { key: template.id, body: toUpdateInput(next) },
        {
          onSuccess: (saved) => {
            if (mine !== generation.current) return;
            setRevision(saved.updated_at || new Date().toISOString());
            setState({ kind: "saved" });
          },
          onError: (err) => {
            if (mine !== generation.current) return;
            const copy = templateErrorCopy(toEmailFailure(err));
            setState({ kind: "error", message: `${copy.title}. ${copy.body}` });
          },
        }
      );
    },
    [saveTemplate, template]
  );

  // The latest draft and whether it still waits to be saved, for callbacks
  // that must not re-create on every keystroke and for the unmount flush.
  const latest = useRef<DraftFields | null>(null);
  const unsaved = useRef(false);
  useEffect(() => {
    latest.current = draft;
  }, [draft]);

  const update = useCallback(
    (patch: Partial<DraftFields>) => {
      const prev = latest.current;
      if (!prev) return;
      const next = { ...prev, ...patch };
      latest.current = next;
      unsaved.current = true;
      setDraft(next);
      setState({ kind: "pending" });
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        timer.current = null;
        unsaved.current = false;
        flush(next);
      }, SAVE_DELAY_MS);
    },
    [flush]
  );

  // Leaving mid-pause still saves the last edit; the request outlives the page.
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      if (unsaved.current && latest.current) flushRef.current(latest.current);
    },
    []
  );

  return { draft, update, state, revision, errors };
}
