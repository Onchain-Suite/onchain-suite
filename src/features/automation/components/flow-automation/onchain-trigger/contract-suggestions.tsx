import type { ContractSuggestion } from "@/automation/contracts";
import {
  buildSuggestionPatch,
  suggestionKey,
} from "@/automation/utils/onchain-trigger";

export interface ContractSuggestionsProps {
  suggestions: ContractSuggestion[];
  onChange: (patch: Record<string, unknown>) => void;
}

/**
 * The org's other saved contracts that CAN fire the preset, offered when the
 * chosen one cannot. Accepting also sets the chain: a suggestion on another
 * chain is useless without it.
 */
export function ContractSuggestions({
  suggestions,
  onChange,
}: ContractSuggestionsProps) {
  return (
    <div className="space-y-2 rounded-xl border border-warning/25 bg-warning-bg p-3">
      <p className="text-[11px] leading-5 text-muted-foreground">
        This contract doesn&rsquo;t emit the event this trigger needs. One of
        your saved contracts does:
      </p>
      {suggestions.map((s) => (
        <button
          key={suggestionKey(s)}
          type="button"
          onClick={() => onChange(buildSuggestionPatch(s))}
          className="flex w-full items-start justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2 text-left transition-colors hover:bg-muted"
        >
          <span className="min-w-0">
            <span className="block text-xs font-medium text-foreground">
              {s.label?.trim() ? s.label : s.address}
            </span>
            <span className="block text-[11px] leading-5 text-muted-foreground">
              {s.reason}
            </span>
          </span>
          <span className="shrink-0 text-[11px] font-medium text-link">
            Use this
          </span>
        </button>
      ))}
    </div>
  );
}
