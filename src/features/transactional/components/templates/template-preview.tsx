"use client";

import { memo, useEffect, useMemo, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import type { TemplateVariable } from "../../contracts/templates";
import { toEmailFailure } from "../../emails.service";
import { useTemplateRender } from "../../hooks/use-templates";
import { previewVariables, templateErrorCopy } from "../../utils/templates";
import { Notice } from "../shell/notice";
import { Segmented } from "@/shared/components/page/segmented";
import { Input } from "@/shared/components/ui/input";

type View = "html" | "text";

const VIEWS: { key: View; label: string }[] = [
  { key: "html", label: "HTML" },
  { key: "text", label: "Plain text" },
];

function Issues({
  missing,
  unknown,
  warnings,
}: {
  missing: string[];
  unknown: string[];
  warnings: { code: string | null; message: string }[];
}) {
  if (!missing.length && !unknown.length && !warnings.length) {
    return (
      <p className="text-[12px] text-(--status-success-text)">
        Renders cleanly with these values.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-1 text-[12.5px]">
      {missing.length ? (
        <li className="text-(--status-error-text)">
          Missing required:{" "}
          <span className="font-mono">{missing.join(", ")}</span>. A send
          without them is refused.
        </li>
      ) : null}
      {unknown.length ? (
        <li className="text-(--status-warning-text)">
          Not declared: <span className="font-mono">{unknown.join(", ")}</span>
        </li>
      ) : null}
      {warnings.map((w) => (
        <li
          key={`${w.code ?? ""}:${w.message}`}
          className="text-(--status-warning-text)"
        >
          {w.message}
        </li>
      ))}
    </ul>
  );
}

/**
 * The preview: the saved draft (or a published version) rendered by the API's
 * `validate`, the same renderer a send uses, with values typed here. The HTML
 * renders in a sandboxed frame with scripts off, so a template can't run code
 * in the dashboard.
 */
export const TemplatePreview = memo(function TemplatePreview({
  templateId,
  revision,
  version,
  variables,
}: {
  templateId: string;
  revision: string;
  /** null previews the draft. */
  version: number | null;
  variables: TemplateVariable[];
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [view, setView] = useState<View>("html");
  // Typing a value re-renders after a pause, not on every key.
  const [settled, setSettled] = useState(values);
  useEffect(() => {
    const t = window.setTimeout(() => setSettled(values), 400);
    return () => window.clearTimeout(t);
  }, [values]);
  const sent = useMemo(() => previewVariables(settled), [settled]);
  const render = useTemplateRender({
    idOrAlias: templateId,
    revision,
    version,
    variables: sent,
  });

  let body: React.ReactNode;
  if (render.isPending) {
    body = <Skeleton className="h-[360px] w-full rounded-lg" />;
  } else if (render.isError) {
    const copy = templateErrorCopy(toEmailFailure(render.error));
    body = <Notice title="Couldn't render the preview">{copy.body}</Notice>;
  } else {
    const r = render.data;
    body = (
      <div className="flex flex-col gap-3">
        <div className="rounded-lg border border-(--border-subtle) bg-(--bg-sunken) px-3 py-2">
          <p className="text-[11px] font-semibold tracking-[0.3px] text-(--text-tertiary) uppercase">
            Subject
          </p>
          <p className="mt-0.5 text-sm font-medium break-words text-(--text-primary)">
            {r.subject || "(empty)"}
          </p>
        </div>
        <Segmented
          label="Preview format"
          options={VIEWS}
          value={view}
          onChange={setView}
        />
        {view === "html" ? (
          r.html ? (
            <iframe
              title="Template preview"
              sandbox=""
              srcDoc={r.html}
              className="h-[420px] w-full rounded-lg border border-(--border-subtle) bg-white"
            />
          ) : (
            <Notice>No HTML part. Clients show the plain text.</Notice>
          )
        ) : r.text ? (
          <pre className="max-h-[420px] overflow-auto rounded-lg bg-(--tint-hover) px-3 py-2.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-(--text-primary)">
            {r.text}
          </pre>
        ) : (
          <Notice>
            No plain-text part. Add one for clients that skip HTML.
          </Notice>
        )}
        <Issues missing={r.missing} unknown={r.unknown} warnings={r.warnings} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {variables.length > 0 ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {variables
            .filter((v) => v.name)
            .map((v) => (
              <label key={v.name} className="flex flex-col gap-1">
                <span className="font-mono text-[11.5px] text-(--text-tertiary)">
                  {v.name}
                  {v.required ? " *" : ""}
                </span>
                <Input
                  className="h-9 text-[12.5px]"
                  value={values[v.name] ?? ""}
                  placeholder={v.default ?? (v.required ? "Required" : "Blank")}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [v.name]: e.target.value }))
                  }
                />
              </label>
            ))}
        </div>
      ) : null}
      {render.isFetching && !render.isPending ? (
        <p className="text-[11.5px] text-(--text-tertiary)" aria-live="polite">
          Rendering…
        </p>
      ) : null}
      {body}
    </div>
  );
});
