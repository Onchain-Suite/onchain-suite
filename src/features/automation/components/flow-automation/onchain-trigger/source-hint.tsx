import { PROPERTY_HINT_CLASS } from "../property-select";
import type { ContractEventsResponse } from "@/automation/contracts";

export interface SourceHintProps {
  source: ContractEventsResponse["source"] | undefined;
  hasOptions: boolean;
}

/** Says where the event list came from, or why there is none. */
export function SourceHint({ source, hasOptions }: SourceHintProps) {
  if (source === "live" && hasOptions) {
    return (
      <p className={PROPERTY_HINT_CLASS}>
        Real events read from this contract.
      </p>
    );
  }
  if (source === "unavailable") {
    return (
      <p className={PROPERTY_HINT_CLASS}>
        Couldn&rsquo;t read this contract&rsquo;s events right now. Check the
        chain is right and try again.
      </p>
    );
  }
  if (source === "unsupported") {
    return (
      <p className={PROPERTY_HINT_CLASS}>
        Event resolution isn&rsquo;t available for this chain yet.
      </p>
    );
  }
  return null;
}
