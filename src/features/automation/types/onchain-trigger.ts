import type { ContractEventOption } from "@/automation/contracts";

/** A saved contract offered in the trigger's contract picker. */
export interface ContractCatalogEntry {
  address: string;
  name: string;
  chain: string;
}

/** The amount text being typed, kept while it still matches the stored filter. */
export interface AmountDraft {
  text: string;
  /** The base-unit value the typed text produced. */
  base: string;
  /** The stored value when typing began. */
  from: string;
}

/** What the amount field commits when the user types: draft plus node patch. */
export interface ThresholdChange {
  draft: AmountDraft;
  patch: Record<string, unknown>;
}

/** The part of a real contract event the trigger keeps for matching. */
export interface ContractEventKey {
  topic0?: string;
}

/** One picker option for a contract's own events. */
export type ContractEventPickerOption = Pick<
  ContractEventOption,
  "value" | "label"
>;

/** Which sentence the contract field shows under its inputs. */
export type ContractHintKind =
  | "manual"
  | "pick"
  | "checking"
  | "confirmed"
  | "mismatch"
  | "unconfirmed"
  | "default";
