import type { MigrateSetupLimits } from "@/integrations/types/migrate-setup";

const FULL: MigrateSetupLimits = { preview: "full", fieldMap: true };

/**
 * What a source's setup cannot do yet, per the backend (2026-12-12), so the
 * wizard says so instead of showing an empty preview or a map that does
 * nothing. Braze exports asynchronously, so it has no preview rows; Iterable
 * previews only a chosen list; the field map is not applied to the three
 * export sources, which bring their own attributes across.
 */
const LIMITS: Readonly<Record<string, MigrateSetupLimits>> = {
  braze: { preview: "none", fieldMap: false },
  customerio: { preview: "full", fieldMap: false },
  iterable: { preview: "needs-selection", fieldMap: false },
};

export const setupLimitsFor = (connector: string): MigrateSetupLimits =>
  LIMITS[connector] ?? FULL;
