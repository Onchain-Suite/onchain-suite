import type { ConnectorDef } from "../types/connectors";

/** The GA4 field that carries a customer's own service-account key. */
export const GA4_KEY_FIELD = "serviceAccountKey";

/**
 * The GA4 form when the workspace has its own service account: the same
 * fields less the key file, and no Google Cloud instructions, because the
 * numbered steps above the form say what to do instead.
 */
export function ga4WorkspaceDef(def: ConnectorDef): ConnectorDef {
  return {
    ...def,
    fields: def.fields.filter((f) => f.key !== GA4_KEY_FIELD),
    where: undefined,
  };
}
