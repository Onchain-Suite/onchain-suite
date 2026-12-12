"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { htmlSizeLabel, isRiskyHtml } from "@/automation/utils/paste-html";

export interface PasteHtmlFormProps {
  initial: string;
  onClose: () => void;
  onSave: (html: string) => void;
}

/**
 * The editor inside the paste dialog. It is mounted fresh each time the dialog
 * opens (and keyed on `initial`), so the draft starts from the saved HTML
 * without an effect to copy it in.
 */
export function PasteHtmlForm({
  initial,
  onClose,
  onSave,
}: PasteHtmlFormProps) {
  const [html, setHtml] = useState(initial);
  const trimmed = html.trim();
  const risky = isRiskyHtml(html);
  return (
    <>
      <DialogHeader>
        <DialogTitle>Paste the email&apos;s HTML</DialogTitle>
        <DialogDescription>
          Open the .html file in any text editor, copy everything, and paste it
          here. Images need to be hosted (https links).
        </DialogDescription>
      </DialogHeader>
      <textarea
        aria-label="Email HTML"
        rows={10}
        spellCheck={false}
        className="abp-input abp-mono"
        value={html}
        placeholder="<!doctype html>…"
        onChange={(e) => setHtml(e.target.value)}
      />
      {trimmed && (
        <p className={risky ? "abp-warn" : "abp-hint"}>
          {htmlSizeLabel(html)}
          {risky
            ? " · has scripts, frames or forms, which inboxes strip"
            : " · looks inbox-safe"}
        </p>
      )}
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={!trimmed} onClick={() => onSave(html)}>
          Use this HTML
        </Button>
      </DialogFooter>
    </>
  );
}
