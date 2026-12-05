import { NoValue } from "@/automation/components/no-value";
import type { EmailKindCounts } from "@/automation/contracts";
import {
  primaryEmailKindFigures,
  secondaryEmailKindFigures,
} from "@/automation/utils/email-kinds";

export interface EmailKindsPanelProps {
  kinds: EmailKindCounts | null;
  /** What was counted, e.g. "Distinct contacts ever enrolled". */
  scope: string;
}

/**
 * Company vs personal email, counted in distinct contacts. Company and
 * personal are the question people ask, so they get the large numbers; the
 * other kinds are shown small so the two big ones are not mistaken for the
 * whole population. `kinds` null reads " - " throughout, never 0.
 */
export function EmailKindsPanel({ kinds, scope }: EmailKindsPanelProps) {
  return (
    <section
      aria-label="Contacts by email type"
      className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-foreground">
          Contacts by email type
        </h3>
        <p className="text-xs text-muted-foreground">{scope}</p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4">
        {primaryEmailKindFigures(kinds).map((figure) => (
          <div key={figure.key}>
            <p className="text-sm text-muted-foreground">{figure.label}</p>
            <p
              data-testid={`email-kind-${figure.key}`}
              className="mt-1 text-2xl font-bold tracking-tight tabular-nums text-foreground sm:text-3xl"
            >
              {figure.value ?? <NoValue />}
            </p>
          </div>
        ))}
      </div>
      <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
        {secondaryEmailKindFigures(kinds).map((figure) => (
          <div key={figure.key} className="flex items-baseline gap-1.5">
            <dt>{figure.label}</dt>
            <dd
              data-testid={`email-kind-${figure.key}`}
              className="tabular-nums text-foreground"
            >
              {figure.value ?? <NoValue />}
            </dd>
          </div>
        ))}
      </dl>
      {kinds === null ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Email types are unavailable right now.
        </p>
      ) : null}
    </section>
  );
}
