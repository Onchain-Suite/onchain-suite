export interface InterfaceHelpProps {
  isSolana: boolean;
  /** True when no event at all could be read, not just when a list is partial. */
  noEvents: boolean;
  onOpen: () => void;
}

/**
 * Offered at the exact moment the gap appears: we could not read this
 * contract's events, and the user has the ABI (or Solana IDL) to hand.
 */
export function InterfaceHelp({
  isSolana,
  noEvents,
  onOpen,
}: InterfaceHelpProps) {
  const kind = isSolana ? "IDL" : "ABI";
  return (
    <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
      <p className="text-[11px] leading-5 text-muted-foreground">
        {noEvents ? (
          isSolana ? (
            <>
              Solana programs don&rsquo;t publish an ABI, so there is nothing to
              read here automatically.
            </>
          ) : (
            <>
              No events could be read from this contract. A verified contract
              lists its full ABI; an unverified one only shows events emitted in
              the last ~2,000 blocks.
            </>
          )
        ) : (
          <>
            Paste the {kind} to name every event this contract can emit, not
            just the ones seen recently.
          </>
        )}{" "}
        <span className="text-foreground">
          Paste the {kind} and the full list appears here.
        </span>
      </p>
      <button
        type="button"
        onClick={onOpen}
        className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-medium text-link transition-colors hover:bg-primary/15"
      >
        Paste {kind}
      </button>
    </div>
  );
}
