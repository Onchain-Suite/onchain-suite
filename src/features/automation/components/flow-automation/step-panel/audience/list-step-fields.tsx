import { Field } from "../panel-ui";
import { CreateRow } from "./create-row";
import {
  PropertySelect,
  type PropertySelectOption,
} from "@/automation/components/flow-automation/property-select";
import {
  LIST_ADD_HINT,
  LIST_REMOVE_HINT,
} from "@/automation/constants/audience-step";

export interface ListStepFieldsProps {
  value: string;
  options: PropertySelectOption[];
  loading: boolean;
  removing: boolean;
  creating: boolean;
  onChange: (value: string) => void;
  onCreate: (name: string) => void;
}

/** Add to or remove from a list. */
export function ListStepFields({
  value,
  options,
  loading,
  removing,
  creating,
  onChange,
  onCreate,
}: ListStepFieldsProps) {
  return (
    <Field label="List" hint={removing ? LIST_REMOVE_HINT : LIST_ADD_HINT}>
      <PropertySelect
        value={value}
        options={options}
        onChange={onChange}
        placeholder={loading ? "Loading lists…" : "Choose a list"}
      />
      {!removing && (
        <CreateRow
          placeholder="Or create a new list"
          pending={creating}
          onCreate={onCreate}
        />
      )}
    </Field>
  );
}
