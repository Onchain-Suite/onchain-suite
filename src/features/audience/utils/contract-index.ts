import type {
  ContractIndexPhase,
  ExplorerEvent,
  ParsedAbi,
} from "../contracts";

/** Pending and backfilling are still moving; the list polls while any is. */
export const isIndexMoving = (phase: ContractIndexPhase) =>
  phase === "pending" || phase === "backfilling";

export type PhaseBadgeVariant =
  | "info-light"
  | "primary-light"
  | "success-light"
  | "destructive-light"
  | "secondary";

export interface PhasePresentation {
  label: string;
  variant: PhaseBadgeVariant;
  blurb: string;
}

export const PHASE_PRESENTATION: Record<ContractIndexPhase, PhasePresentation> =
  {
    pending: {
      label: "Pending",
      variant: "info-light",
      blurb: "Queued. The first read starts within a minute.",
    },
    backfilling: {
      label: "Backfilling",
      variant: "primary-light",
      blurb: "Reading past events from the start block.",
    },
    live: {
      label: "Live",
      variant: "success-light",
      blurb: "Caught up. New events arrive as blocks confirm.",
    },
    failed: {
      label: "Failed",
      variant: "destructive-light",
      blurb: "Indexing stopped after repeated errors.",
    },
    stopped: {
      label: "Stopped",
      variant: "secondary",
      blurb: "No longer followed. Indexed events are kept.",
    },
  };

/** 0..1 as a whole percent, or null when there is no progress to show yet. */
export function progressPercent(progress: number | null): number | null {
  if (progress === null || !Number.isFinite(progress)) return null;
  return Math.max(0, Math.min(100, Math.floor(progress * 100)));
}

const countFormat = new Intl.NumberFormat("en-US");
export const formatCount = (n: number) => countFormat.format(n);

export type LookupProblem =
  | { kind: "unverified"; message: string; explorer: string | null }
  | { kind: "rate-limited"; message: string }
  | { kind: "invalid"; message: string }
  | { kind: "failed"; message: string };

type ApiError = Error & {
  status?: number;
  code?: string;
  cause?: { response?: { data?: unknown } };
};

const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;

/** A field of the backend error's `details` (the original exception body). */
export function errorDetail(error: unknown, field: string): unknown {
  const data = record((error as ApiError | null)?.cause?.response?.data);
  const details = record(record(data?.error)?.details) ?? data;
  return details?.[field];
}

/** Sort a lookup failure into what the dialog does next. */
export function readLookupError(error: unknown): LookupProblem {
  const e = error as ApiError | null;
  const message = e?.message ?? "Could not look up this contract.";
  const code = e?.code;
  if (code === "ABI_NOT_FOUND" || (e?.status === 404 && !code)) {
    const explorer = errorDetail(error, "explorer");
    return {
      kind: "unverified",
      message,
      explorer: typeof explorer === "string" ? explorer : null,
    };
  }
  if (code === "EXPLORER_RATE_LIMITED" || e?.status === 429) {
    return {
      kind: "rate-limited",
      message: "The block explorer is busy. Try the lookup again in a moment.",
    };
  }
  if (
    code === "ADDRESS_INVALID" ||
    code === "CHAIN_NOT_SUPPORTED" ||
    code === "CHAIN_NOT_INDEXABLE"
  ) {
    return { kind: "invalid", message };
  }
  if (e?.name === "CanceledError" || /timeout/i.test(message)) {
    return {
      kind: "failed",
      message: "The lookup took too long. Try again.",
    };
  }
  return { kind: "failed", message };
}

export type PastedAbi =
  { ok: true; abi: unknown[] } | { ok: false; message: string };

/**
 * Validate a pasted ABI before it goes to the server: a JSON array, an object
 * with an `abi` array (a Hardhat or Foundry artifact), or one human-readable
 * `event ...` line per row. The server parses it again; this only catches
 * the obvious mistakes without a round trip.
 */
export function readPastedAbi(text: string): PastedAbi {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, message: "Paste the contract ABI." };
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return {
        ok: false,
        message: "That is not valid JSON. Check it was copied whole.",
      };
    }
    const abi = Array.isArray(parsed)
      ? parsed
      : Array.isArray(record(parsed)?.abi)
        ? (record(parsed)?.abi as unknown[])
        : null;
    if (!abi)
      return {
        ok: false,
        message: "Expected a JSON array, or an object with an abi array.",
      };
    const hasEvent = abi.some((item) => record(item)?.type === "event");
    if (!hasEvent)
      return { ok: false, message: "That ABI has no events to index." };
    return { ok: true, abi };
  }
  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.some((line) => /^event\s+\w+\s*\(/.test(line))) {
    return { ok: true, abi: lines.filter((line) => /^event\s/.test(line)) };
  }
  return {
    ok: false,
    message:
      "Paste the ABI as JSON, or as event lines like event Transfer(address indexed from, ...).",
  };
}

/** parse-abi descriptors in the lookup's event shape. */
export function eventsFromParsedAbi(parsed: ParsedAbi): ExplorerEvent[] {
  return parsed.events.map((e) => ({
    name: e.name,
    signature: e.signature,
    topic0: e.topic0.toLowerCase(),
    inputs: e.inputs,
    actor: e.actorCandidates?.[0] ?? null,
  }));
}

/** The typed signature with argument names, for the event checklist. */
export function typedSignature(event: ExplorerEvent): string {
  const args = event.inputs
    .map((i) =>
      [i.type, i.indexed ? "indexed" : "", i.name].filter(Boolean).join(" ")
    )
    .join(", ");
  return `${event.name}(${args})`;
}

/** Messages for a failed create, by the backend's code. */
export function createErrorMessage(error: unknown): string {
  const e = error as ApiError | null;
  switch (e?.code) {
    case "ALREADY_INDEXED":
      return "This contract is already being indexed. Find it in the Events tab.";
    case "DEPLOYMENT_UNKNOWN":
      return "We could not find when this contract was deployed. Start from now or from a block.";
    case "EXPLORER_RATE_LIMITED":
      return "The block explorer is busy. Try again in a moment.";
    default:
      return e?.message ?? "Could not start indexing this contract.";
  }
}
