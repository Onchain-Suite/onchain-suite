import type { UseFormReturn } from "react-hook-form";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type {
  InAppFieldName,
  InAppFieldSetter,
} from "@/campaigns/types/in-app-message";
import type { CampaignFormData } from "@/campaigns/validations";

/**
 * A setter with a permanent identity, so memoized composer leaves never
 * re-render because the parent did. `as never` sidesteps react-hook-form's
 * path-value generic; every caller passes a string or boolean for a known
 * field.
 */
export function useInAppMessageSetter(
  form: UseFormReturn<CampaignFormData>
): InAppFieldSetter {
  return useStableCallback((name: InAppFieldName, value: string | boolean) =>
    form.setValue(name, value as never, { shouldDirty: true })
  );
}
