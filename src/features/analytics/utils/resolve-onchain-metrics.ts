import type { ChartData } from "../contracts";
import type { SourceData } from "../hooks/use-analytics-source";
import { empty, type Row } from "./metric-helpers";

/** On-chain measures: activity and holders by balance. */

export function onchainActivity(d: Partial<SourceData>): ChartData {
  const o = d.onchain?.onchain;
  if (!o) return empty("metric", "count", "Loading.");
  const rows: Row[] = [{ metric: "New holders", value: o.newHolders }];
  if (o.postMessageConversions !== null)
    rows.push({
      metric: "Actions after a message",
      value: o.postMessageConversions,
    });
  if (o.swaps !== null) rows.push({ metric: "Swaps", value: o.swaps });
  return {
    categoryKey: "metric",
    rows,
    series: [{ key: "value", label: "This period" }],
    unit: "count",
    total: o.newHolders,
    ...(rows.every((r) => r.value === 0)
      ? {
          emptyReason:
            "No on-chain activity from your contracts in this period.",
        }
      : {}),
  };
}

export function holdersByBalance(d: Partial<SourceData>): ChartData {
  const h = d.holders;
  if (!h) return empty("band", "count", "Loading.");
  if (h.totalHolders === 0)
    return empty(
      "band",
      "count",
      "No holders indexed yet. Index a contract in Integrations."
    );
  return {
    categoryKey: "band",
    rows: h.buckets.map((b) => ({ band: b.range, value: b.wallets })),
    series: [{ key: "value", label: "Wallets" }],
    unit: "count",
    total: h.totalHolders,
  };
}
