interface MissingFieldsNoticeProps {
  fields: string[];
}

/** Merge variables that will not resolve for this audience (they block the
 *  send until they have values or fallbacks). */
export function MissingFieldsNotice({ fields }: MissingFieldsNoticeProps) {
  return (
    <div className="rounded-2xl border border-warning/40 bg-warning/10 p-4">
      <div className="text-sm font-medium text-foreground">
        {fields.length} merge variable
        {fields.length > 1 ? "s" : ""} won&apos;t resolve for this audience
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        The send will be blocked until these have values or fallbacks:
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {fields.map((field) => (
          <span
            key={field}
            className="rounded-full bg-background px-2 py-0.5 font-mono text-[11px] text-foreground ring-1 ring-border"
          >
            {`{{ ${field} }}`}
          </span>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Edit the template and add a fallback - e.g.{" "}
        <span className="font-mono">{'{{ ens_name | default: "there" }}'}</span>{" "}
        - or switch to a wallet-aware token like{" "}
        <span className="font-mono">{"{{ greeting_name }}"}</span>, which never
        renders blank.
      </p>
    </div>
  );
}
