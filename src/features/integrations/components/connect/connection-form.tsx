"use client";

import { GuidedKeySteps } from "./guided-key-steps";
import { KeyConnectionForm } from "./key-connection-form";
import { OauthConnectPanel } from "./oauth-connect-panel";
import type { ConnectionSummary } from "@/integrations/contracts";
import { migrateRecipeFor } from "@/integrations/data/recipes/migrate-recipes";
import type { ConnectorDef } from "@/integrations/types/connectors";

export interface ConnectionFormProps {
  def: ConnectorDef;
  orgId: string | null;
  onSaved?: (conn: ConnectionSummary) => void;
  onCancel?: () => void;
}

/**
 * How one connector connects. By consent: the OAuth hand-off, with the
 * guided key form behind it when the provider has a key fallback. By key: the
 * recipe's steps (deep link, permissions, numbered steps) above the form when
 * there is a recipe, the plain form when there is not.
 */
export function ConnectionForm({
  def,
  orgId,
  onSaved,
  onCancel,
}: ConnectionFormProps) {
  const recipe = migrateRecipeFor(def.id);
  const guided = recipe?.keyPage || recipe?.steps?.length ? recipe : null;

  const keyForm = (
    <div className="space-y-4">
      {guided ? <GuidedKeySteps recipe={guided} /> : null}
      <KeyConnectionForm
        def={def}
        onSaved={onSaved}
        onCancel={onCancel}
        hideWhere={Boolean(guided)}
      />
    </div>
  );

  if (def.connect === "oauth") {
    const hasKeyFallback =
      def.fields.length > 0 && recipe?.fallbackMode === "guided-key";
    return (
      <OauthConnectPanel
        def={def}
        orgId={orgId}
        onCancel={onCancel}
        keyFallback={hasKeyFallback ? keyForm : undefined}
      />
    );
  }

  return keyForm;
}
