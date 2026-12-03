import { memo } from "react";

import type { OtpPreview } from "../../utils/otp";

/**
 * The built-in one-time code email as it reads in an inbox, and an
 * illustration of the card Gmail may add above it. The real email is rendered
 * by the API; this mirrors its shape, not its exact pixels.
 */
export const OtpPreviewCard = memo(function OtpPreviewCard({
  preview,
  from,
}: {
  preview: OtpPreview;
  from: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div
        aria-label="Illustration of Gmail's code card"
        className="flex items-center justify-between gap-3 rounded-lg border border-(--border-subtle) bg-(--bg-sunken) px-3 py-2"
      >
        <span className="text-[12.5px] text-(--text-secondary)">
          Code requested
        </span>
        <span className="flex items-center gap-2">
          <span className="font-mono text-sm font-semibold tracking-[1px] text-(--text-primary)">
            {preview.code}
          </span>
          <span className="rounded-md bg-(--bg-brand-subtle) px-2 py-0.5 text-[12px] font-medium text-primary">
            Copy code
          </span>
        </span>
      </div>
      <div className="overflow-hidden rounded-lg border border-(--border-subtle) bg-card">
        <div className="border-b border-(--border-subtle) px-4 py-3">
          <p className="text-sm font-semibold break-words text-(--text-primary)">
            {preview.subject}
          </p>
          <p className="mt-0.5 truncate text-[12px] text-(--text-tertiary)">
            {from}
          </p>
        </div>
        <div className="flex flex-col gap-3 px-4 py-4 text-[13.5px] leading-relaxed text-(--text-secondary)">
          <p>{preview.lead}</p>
          <p className="font-mono text-[28px] leading-8 font-semibold tracking-[4px] text-(--text-primary)">
            {preview.code}
          </p>
          <p>{preview.expiry}</p>
          <p className="border-t border-(--border-subtle) pt-3 text-[12px] text-(--text-tertiary)">
            {preview.footer}
          </p>
        </div>
      </div>
      <details className="text-[12.5px] text-(--text-secondary)">
        <summary className="cursor-pointer text-(--text-tertiary)">
          Plain-text part
        </summary>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-(--tint-hover) px-3 py-2.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-(--text-primary)">
          {preview.text}
        </pre>
      </details>
    </div>
  );
});
