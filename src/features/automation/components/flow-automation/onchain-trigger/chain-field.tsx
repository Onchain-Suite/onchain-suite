import {
  PROPERTY_HINT_CLASS,
  PROPERTY_LABEL_CLASS,
  PropertySelect,
  type PropertySelectOption,
} from "../property-select";
import { asString } from "@/automation/utils/coerce";

export interface ChainFieldProps {
  nodeData: Record<string, unknown>;
  chainOptions: PropertySelectOption[];
  onChange: (patch: Record<string, unknown>) => void;
}

/** Restrict the trigger to one network, or leave it on all chains. */
export function ChainField({
  nodeData,
  chainOptions,
  onChange,
}: ChainFieldProps) {
  return (
    <div className="space-y-2">
      <label className={PROPERTY_LABEL_CLASS}>Chain</label>
      <PropertySelect
        placeholder="All chains"
        value={asString(nodeData.chain)}
        options={chainOptions}
        onChange={(next) => onChange({ chain: next })}
      />
      <p className={PROPERTY_HINT_CLASS}>
        Restrict this trigger to one network, or leave on all chains.
      </p>
    </div>
  );
}
