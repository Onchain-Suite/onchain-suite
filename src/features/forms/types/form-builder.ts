import type { hugeicon } from "@/components/common";

import type { CaptureFieldType } from "../forms.service";

export type BuilderTab = "build" | "submissions" | "share";
export type BuildTab = "fields" | "display" | "settings";
export type MobilePane = "edit" | "preview";
export type PreviewDevice = "desktop" | "mobile";

/** An id + display name pair for the Settings dropdowns (lists, automations). */
export interface NamedOption {
  id: string;
  name: string;
}

/** One entry in the "Add a field" palette. Wallet + social are identity-only. */
export interface FieldPaletteItem {
  type: CaptureFieldType;
  label: string;
  icon: ReturnType<typeof hugeicon>;
  defaultLabel: string;
  identityOnly?: boolean;
}
