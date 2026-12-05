import { findPreferredColumn } from "./result-shaping";
import { STRUCTURED_COLUMN_CANDIDATES } from "@/features/intelligence/constants/chat";
import type {
  StructuredColumns,
  StructuredResultRow,
} from "@/features/intelligence/types/query";

/** Picks, once per answer, which column plays which role in the rows. */
export const resolveStructuredColumns = (
  rows: StructuredResultRow[]
): StructuredColumns => {
  const pick = (role: keyof StructuredColumns) =>
    findPreferredColumn(rows, [...STRUCTURED_COLUMN_CANDIDATES[role]]);
  return {
    holder: pick("holder"),
    amount: pick("amount"),
    share: pick("share"),
    asset: pick("asset"),
    usdValue: pick("usdValue"),
    chain: pick("chain"),
    hash: pick("hash"),
    from: pick("from"),
    to: pick("to"),
    time: pick("time"),
    transactionValue: pick("transactionValue"),
    transactionType: pick("transactionType"),
    baseFee: pick("baseFee"),
    standardFee: pick("standardFee"),
    fastFee: pick("fastFee"),
    slowFee: pick("slowFee"),
  };
};
