import { formatAsOf, formatUsd } from "../../utils";
import type { ContactRow } from "../../utils/contact-row";

/**
 * On-chain portfolio value (what the wallet holds), not est. LTV. Marked when
 * the figure is partial (a chain's data was older than the window and left
 * out), with when it is as of in the tooltip.
 */
export function PortfolioValue({ row }: { row: ContactRow }) {
  if (typeof row.portfolioUsd !== "number") {
    return <span className="text-muted-foreground">-</span>;
  }
  const asOf = formatAsOf(row.onchainAsOf);
  const title = [
    "Portfolio value",
    asOf,
    row.onchainPartial
      ? "partial: some chains have data older than 90 days"
      : null,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <span title={title}>
      {formatUsd(row.portfolioUsd)}
      {row.onchainPartial ? (
        <span className="ms-0.5 text-muted-foreground" aria-label="partial">
          *
        </span>
      ) : null}
    </span>
  );
}
