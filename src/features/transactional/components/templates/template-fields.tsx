"use client";

import { memo, useState } from "react";

import { Segmented } from "@/components/page/segmented";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import type { EmailLayout } from "@/transactional/contracts";
import type { DraftFields } from "@/transactional/utils/templates";

type Body = "html" | "text";

const BODY_OPTIONS: { key: Body; label: string }[] = [
  { key: "html", label: "HTML" },
  { key: "text", label: "Plain text" },
];

function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p className="text-[12px] text-error" role="alert">
      {children}
    </p>
  );
}

export interface TemplateFieldsProps {
  draft: DraftFields;
  errors: Partial<Record<string, string>>;
  onChange: (patch: Partial<DraftFields>) => void;
  /** The workspace's layouts once served (draft T3); null hides the picker. */
  layouts?: EmailLayout[] | null;
}

/**
 * Name, alias, subject and the two bodies. The bodies are code: a monospace
 * area, not a rich editor, because what is typed is exactly what renders.
 */
export const TemplateFields = memo(function TemplateFields({
  draft,
  errors,
  onChange,
  layouts = null,
}: TemplateFieldsProps) {
  const [body, setBody] = useState<Body>("html");
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tpl-edit-name">Name</Label>
          <Input
            id="tpl-edit-name"
            value={draft.name}
            onChange={(e) => onChange({ name: e.target.value })}
          />
          <FieldError>{errors.name}</FieldError>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tpl-edit-alias">Alias</Label>
          <Input
            id="tpl-edit-alias"
            className="font-mono"
            value={draft.alias}
            placeholder="welcome"
            onChange={(e) => onChange({ alias: e.target.value })}
          />
          <FieldError>{errors.alias}</FieldError>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="tpl-edit-subject">Subject</Label>
        <Input
          id="tpl-edit-subject"
          value={draft.subject}
          onChange={(e) => onChange({ subject: e.target.value })}
        />
        <FieldError>{errors.subject}</FieldError>
      </div>
      {draft.preheader !== undefined ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tpl-edit-preheader">Preheader</Label>
          <Input
            id="tpl-edit-preheader"
            value={draft.preheader ?? ""}
            onChange={(e) => onChange({ preheader: e.target.value || null })}
          />
          <p className="text-[12px] text-ink-tertiary">
            The line inboxes show after the subject. Optional.
          </p>
        </div>
      ) : null}
      {draft.layout_id !== undefined && layouts ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tpl-edit-layout">Layout</Label>
          <select
            id="tpl-edit-layout"
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
            value={draft.layout_id ?? ""}
            onChange={(e) => onChange({ layout_id: e.target.value || null })}
          >
            <option value="">No layout</option>
            {layouts.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          <p className="text-[12px] text-ink-tertiary">
            Shared HTML around this template&apos;s HTML. Edit layouts on the
            Templates tab.
          </p>
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor={`tpl-edit-${body}`}>Body</Label>
          <Segmented
            value={body}
            onChange={setBody}
            options={BODY_OPTIONS}
            label="Body format"
          />
        </div>
        {body === "html" ? (
          <Textarea
            id="tpl-edit-html"
            spellCheck={false}
            className="min-h-[320px] font-mono text-[12.5px] leading-relaxed"
            value={draft.html ?? ""}
            placeholder="<p>Hi {{ name }},</p>"
            onChange={(e) => onChange({ html: e.target.value })}
          />
        ) : (
          <Textarea
            id="tpl-edit-text"
            spellCheck={false}
            className="min-h-[320px] font-mono text-[12.5px] leading-relaxed"
            value={draft.text ?? ""}
            placeholder="Hi {{ name }},"
            onChange={(e) => onChange({ text: e.target.value })}
          />
        )}
        <p className="text-[12px] text-ink-tertiary">
          {"{{ name }}"} inserts a variable, HTML-escaped.{" "}
          {"{{ name | default:'there' }}"} falls back when it is blank. Send
          both parts: the plain text is what some clients and screen readers
          show.
        </p>
        <FieldError>{errors.body}</FieldError>
      </div>
    </div>
  );
});
