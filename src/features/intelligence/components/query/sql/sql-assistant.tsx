import {
  RefreshIcon,
  SparklesIcon as SparklesGlyph,
} from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import type { UseSqlAssistantResult } from "@/features/intelligence/hooks/use-sql-assistant";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const SparklesIcon = hugeicon(SparklesGlyph, "SparklesIcon");

interface SqlAssistantProps {
  assistant: UseSqlAssistantResult;
  /** Puts generated or suggested SQL into the editor. */
  onLoadSql: (sql: string, suggestionId?: string) => void;
}

/** The "AI assist" popover: generate SQL, get ideas, or start from a template. */
export function SqlAssistant({ assistant, onLoadSql }: SqlAssistantProps) {
  const {
    assistantPrompt,
    setAssistantPrompt,
    trimmedAssistantPrompt,
    generateSqlMutation,
    suggestionsMutation,
    starters,
    suggestionItems,
  } = assistant;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="AI SQL assistant"
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/15 px-3 py-1.5 text-xs font-medium text-link transition-colors hover:bg-primary/25"
        >
          <SparklesIcon className="h-3.5 w-3.5" aria-hidden="true" />
          AI assist
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(420px,calc(100vw-2rem))] rounded-2xl border-border/70 bg-card/95 p-4 backdrop-blur"
      >
        <div className="space-y-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <SparklesIcon
                className="h-4 w-4 text-primary"
                aria-hidden="true"
              />
              AI SQL assistant
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Describe what you want - generate SQL, get ideas, or start from a
              template.
            </p>
          </div>

          <div className="space-y-2">
            <textarea
              value={assistantPrompt}
              onChange={(e) => setAssistantPrompt(e.target.value)}
              placeholder="e.g. Find dormant high-value wallets that have an email on file"
              className="min-h-[70px] w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary/30"
            />
            <div className="flex gap-2">
              <Button
                type="button"
                onClick={() => generateSqlMutation.mutate()}
                disabled={
                  generateSqlMutation.isPending ||
                  trimmedAssistantPrompt.length === 0
                }
                className="flex-1"
              >
                {generateSqlMutation.isPending ? (
                  <ArrowPathIcon
                    className="mr-2 h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <SparklesIcon className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                Generate SQL
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => suggestionsMutation.mutate()}
                disabled={
                  suggestionsMutation.isPending ||
                  trimmedAssistantPrompt.length === 0
                }
              >
                {suggestionsMutation.isPending ? (
                  <ArrowPathIcon
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  "Ideas"
                )}
              </Button>
            </div>
          </div>

          {generateSqlMutation.data?.sql ? (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
              {generateSqlMutation.data.explanation ? (
                <p className="text-xs leading-5 text-muted-foreground">
                  {generateSqlMutation.data.explanation}
                </p>
              ) : null}
              <pre className="mt-2 max-h-32 overflow-auto rounded-md bg-background p-2 font-mono text-[11px] leading-5 text-foreground">
                {generateSqlMutation.data.sql}
              </pre>
              <Button
                type="button"
                size="sm"
                className="mt-2"
                onClick={() => onLoadSql(generateSqlMutation.data?.sql ?? "")}
              >
                Use this SQL
              </Button>
            </div>
          ) : null}

          {suggestionItems.length > 0 ? (
            <div className="space-y-2">
              <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Suggestions
              </div>
              {suggestionItems.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    s.sqlDraft
                      ? onLoadSql(s.sqlDraft, s.id)
                      : setAssistantPrompt(s.prompt ?? s.title)
                  }
                  className="w-full rounded-lg border border-border bg-background p-3 text-left transition-colors hover:border-primary/30 hover:bg-muted/40"
                >
                  <div className="text-sm font-medium text-foreground">
                    {s.title}
                  </div>
                  {s.reason ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {s.reason}
                    </p>
                  ) : null}
                </button>
              ))}
            </div>
          ) : null}

          {starters.length > 0 ? (
            <div className="space-y-2">
              <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Starter queries
              </div>
              <div className="flex flex-wrap gap-2">
                {starters.slice(0, 6).map((starter) => (
                  <button
                    key={starter.id}
                    type="button"
                    onClick={() => onLoadSql(starter.query)}
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
                  >
                    {starter.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
