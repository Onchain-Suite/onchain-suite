import type {
  ContractIndexDeleteResult,
  ContractIndexView,
} from "../contracts";
import { formatCount } from "./contract-index";

/**
 * Remove (DELETE /contracts/indexes/:id) is permanent: the index and every
 * event it wrote are deleted. Stop keeps them. These helpers keep that
 * difference in one place, pure, so the copy and the cache edits are tested
 * without rendering.
 */

/** The name a person knows the contract by. */
export const indexDisplayName = (index: ContractIndexView) =>
  index.label ?? index.contractName ?? "this contract";

/** The cached list without one index; the same list when it is not there. */
export function withoutIndex(
  list: ContractIndexView[] | undefined,
  id: string
): ContractIndexView[] | undefined {
  if (!list?.some((index) => index.id === id)) return list;
  return list.filter((index) => index.id !== id);
}

/**
 * A 404 on Remove means the index is already gone (deleted in another tab, or
 * a retried request whose first try landed): the outcome the person wanted.
 */
export function isIndexAlreadyGone(error: unknown): boolean {
  return (error as { status?: number } | null)?.status === 404;
}

const events = (n: number) =>
  `${formatCount(n)} indexed event${n === 1 ? "" : "s"}`;

export interface RemoveConfirmCopy {
  title: string;
  body: string;
  confirm: string;
}

/**
 * True only for a real delete answer. A backend that predates full delete
 * answers DELETE with a plain stop (no `deleted`, no `eventsDeleted`), which
 * left the index in place while the app said it was removed, with "NaN
 * indexed events". Anything else is treated as a failed remove.
 */
export function isDeleteResult(
  value: unknown
): value is ContractIndexDeleteResult {
  const v = value as Partial<ContractIndexDeleteResult> | null;
  return (
    v?.deleted === true &&
    typeof v.eventsDeleted === "number" &&
    Number.isFinite(v.eventsDeleted)
  );
}

/** Shown when the server answered DELETE without deleting. */
export const NOT_DELETED_MESSAGE =
  "The server did not delete this index. It may still be updating; try again in a few minutes.";

/** The confirm dialog's words. Destructive, so it says exactly what goes. */
export function removeConfirmCopy(index: ContractIndexView): RemoveConfirmCopy {
  return {
    title: `Remove ${indexDisplayName(index)} permanently?`,
    body:
      `This deletes the index and its ${events(index.eventsIndexed)} from every ` +
      "wallet's activity. It cannot be undone. To stop new events but keep " +
      "the ones already indexed, use Stop instead.",
    confirm: "Delete index and events",
  };
}

/** What a finished Remove says. */
export function removedMessage(
  index: ContractIndexView,
  result: ContractIndexDeleteResult | null
): string {
  const name = indexDisplayName(index);
  if (!result) return `Removed ${name}.`;
  return result.pending
    ? `Removed ${name}. Its ${events(result.eventsDeleted)} are being deleted.`
    : `Removed ${name} and its ${events(result.eventsDeleted)}.`;
}

/** Messages for a failed Remove, by the backend's code. */
export function removeIndexErrorMessage(error: unknown): string {
  const e = error as (Error & { code?: string }) | null;
  if (e?.code === "INDEX_BUSY") {
    return "This index is busy writing. Try removing it again in a moment.";
  }
  if (e?.name === "CanceledError" || /timeout/i.test(e?.message ?? "")) {
    return "Removing took too long to answer. If the index is still listed, try again.";
  }
  const message = e?.message?.trim();
  if (message) return message;
  return "Could not remove this index.";
}
