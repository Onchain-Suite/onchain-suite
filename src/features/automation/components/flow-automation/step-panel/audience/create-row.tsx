import { useCreateRow } from "@/automation/hooks/use-create-row";

export interface CreateRowProps {
  placeholder: string;
  pending: boolean;
  onCreate: (name: string) => void;
}

/** "Type a name, Create": a new tag or list without leaving the builder. */
export function CreateRow({ placeholder, pending, onCreate }: CreateRowProps) {
  const row = useCreateRow(pending, onCreate);
  return (
    <div className="abp-create">
      <input
        className="abp-input"
        value={row.name}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => row.setName(e.target.value)}
        onKeyDown={row.onKeyDown}
      />
      <button
        type="button"
        disabled={!row.canCreate}
        onClick={row.submit}
        className="shrink-0 rounded-lg border border-border px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
      >
        {pending ? "Creating…" : "Create"}
      </button>
    </div>
  );
}
