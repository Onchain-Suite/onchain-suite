import { SEND_LIMITS } from "@/transactional/utils/settings";

const CARD = "rounded-xl border border-line-subtle bg-card p-4 sm:p-5";

/** Limits: what the API enforces, as facts. */
export function LimitsCard() {
  return (
    <section className={CARD} aria-labelledby="tx-limits-title">
      <h2
        id="tx-limits-title"
        className="text-sm font-semibold text-foreground"
      >
        Limits
      </h2>
      <dl className="mt-3 grid grid-cols-[110px_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[12.5px]">
        {SEND_LIMITS.map((l) => (
          <div key={l.label} className="contents">
            <dt className="text-ink-tertiary">{l.label}</dt>
            <dd className="text-foreground">{l.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
