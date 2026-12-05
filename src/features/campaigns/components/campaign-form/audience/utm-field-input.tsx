import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { Input } from "@/components/ui/input";

import type { UtmField } from "@/campaigns/constants/audience-step";
import type { CampaignFormData } from "@/campaigns/validations";

interface UtmFieldInputProps {
  form: UseFormReturn<CampaignFormData>;
  field: UtmField;
}

/** One UTM input; subscribes to its own field so typing re-renders only it. */
export function UtmFieldInput({ form, field }: UtmFieldInputProps) {
  const value = useWatch({ control: form.control, name: field.name });
  return (
    <div className={field.name === "utmContent" ? "sm:col-span-2" : ""}>
      <label className="text-xs font-medium text-muted-foreground">
        utm_{field.label}
      </label>
      <Input
        value={value ?? ""}
        onChange={(e) =>
          form.setValue(field.name, e.target.value, { shouldDirty: true })
        }
        placeholder={field.placeholder}
        className="mt-1 h-9 rounded-lg"
      />
    </div>
  );
}
