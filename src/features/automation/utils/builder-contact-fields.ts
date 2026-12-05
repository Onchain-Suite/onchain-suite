import type { ContactFieldDefinition } from "../contracts";
import type { AudienceContactFieldDefinition } from "@/audience";

/**
 * The builder's view of the org's contact fields, derived (`select`) from the
 * one `GET /contact-fields` read. `null` stays `null`: the backend has no such
 * route, which is told apart from "no fields". Blank keys are dropped and a
 * blank label falls back to the key.
 */
export const toBuilderContactFields = (
  defs: AudienceContactFieldDefinition[] | null
): ContactFieldDefinition[] | null => {
  if (!defs) return null;
  const out: ContactFieldDefinition[] = [];
  for (const def of defs) {
    const key = def.key.trim();
    if (!key) continue;
    out.push({
      key,
      label: def.label.trim() || key,
      type: def.type,
      options: def.options.flatMap((option) => {
        const value = option.trim();
        return value ? [{ value, label: value }] : [];
      }),
    });
  }
  return out;
};
