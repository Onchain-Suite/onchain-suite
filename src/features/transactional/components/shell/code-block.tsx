import { CopyButton } from "@/components/common/copy-button";

/** A snippet to paste, with a copy button. Styled like the API reference's request. */
export function CodeBlock({
  code,
  label = "Copy",
}: {
  code: string;
  label?: string;
}) {
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-lg bg-(--tint-hover) px-3 py-2.5 pr-11 font-mono text-xs leading-relaxed text-(--text-primary)">
        <code>{code}</code>
      </pre>
      <div className="absolute top-1.5 right-1.5">
        <CopyButton value={code} label={label} />
      </div>
    </div>
  );
}
