import { Field } from "../panel-ui";
import { CreateRow } from "./create-row";
import { TagChips } from "./tag-chips";
import {
  PropertySelect,
  type PropertySelectOption,
} from "@/automation/components/flow-automation/property-select";
import {
  TAG_ADD_HINT,
  TAG_ADD_LABEL,
  TAG_REMOVE_HINT,
  TAG_REMOVE_LABEL,
} from "@/automation/constants/audience-step";
import {
  addTag,
  removeTag,
  unchosenOptions,
} from "@/automation/utils/tag-selection";

export interface TagStepFieldsProps {
  tags: string[];
  options: PropertySelectOption[];
  loading: boolean;
  removing: boolean;
  creating: boolean;
  onChange: (tags: string[]) => void;
  onCreate: (name: string) => void;
}

const pickerPlaceholder = (loading: boolean, removing: boolean): string => {
  if (loading) return "Loading tags…";
  return removing ? "Choose a tag to remove" : "Choose a tag";
};

/** Add or remove tags: the chosen ones as chips, then a picker for more. */
export function TagStepFields({
  tags,
  options,
  loading,
  removing,
  creating,
  onChange,
  onCreate,
}: TagStepFieldsProps) {
  return (
    <Field
      label={removing ? TAG_REMOVE_LABEL : TAG_ADD_LABEL}
      hint={removing ? TAG_REMOVE_HINT : TAG_ADD_HINT}
    >
      {tags.length > 0 && (
        <TagChips
          tags={tags}
          onRemove={(tag) => onChange(removeTag(tags, tag))}
        />
      )}
      <PropertySelect
        value=""
        options={unchosenOptions(options, tags)}
        onChange={(next) => {
          const added = addTag(tags, next);
          if (added !== tags) onChange(added);
        }}
        placeholder={pickerPlaceholder(loading, removing)}
      />
      {!removing && (
        <CreateRow
          placeholder="Or create a new tag"
          pending={creating}
          onCreate={onCreate}
        />
      )}
    </Field>
  );
}
