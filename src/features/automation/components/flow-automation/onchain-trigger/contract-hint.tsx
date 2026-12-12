import { memo } from "react";

import { PROPERTY_HINT_CLASS } from "../property-select";
import type { PresetEventMatch } from "@/automation/contracts";
import type { ContractHintKind } from "@/automation/types/onchain-trigger";

export interface ContractHintProps {
  kind: ContractHintKind;
  presetMatch: PresetEventMatch | undefined;
}

/**
 * The sentence under the contract inputs. The old copy promised a preset
 * always fires; that is only true when the backend confirms the contract
 * emits the preset's event, so the other answers say what to do instead.
 */
export const ContractHint = memo(function ContractHint({
  kind,
  presetMatch,
}: ContractHintProps) {
  switch (kind) {
    case "manual":
      return (
        <p className={PROPERTY_HINT_CLASS}>
          Pick a saved contract or paste an address, then choose its chain below
          to load that contract&rsquo;s events.
        </p>
      );
    case "pick":
      return (
        <p className={PROPERTY_HINT_CLASS}>
          Pick a contract to check this trigger can fire on it.
        </p>
      );
    case "checking":
      return (
        <p className={PROPERTY_HINT_CLASS}>
          Checking which events this contract emits&hellip;
        </p>
      );
    case "confirmed":
      return (
        <p className={PROPERTY_HINT_CLASS}>
          Fires on{" "}
          <span className="font-medium text-success">
            {presetMatch?.resolvedEvent?.name}
          </span>
          , which this contract emits. Change it below if that is the wrong
          event.
        </p>
      );
    case "mismatch":
      return (
        <p className="text-xs leading-relaxed text-error">
          {presetMatch?.message}
        </p>
      );
    case "unconfirmed":
      return (
        <p className="text-xs leading-relaxed text-warning">
          {presetMatch?.message}
        </p>
      );
    default:
      return (
        <p className={PROPERTY_HINT_CLASS}>
          That&rsquo;s all this trigger needs: it fires automatically on the
          matching on-chain activity for this contract.
        </p>
      );
  }
});
