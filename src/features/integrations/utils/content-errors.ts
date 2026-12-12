import { ConnectionsError } from "./connection-errors";

/* What a failed Canva or Figma call means, in plain words, and whether trying
 * again as is might work. Codes from onchain-backend, 2026-12-12. Pure. */

export interface ImportFailure {
  message: string;
  /** Worth another go as is: the provider was slow or had a bad moment. */
  retryable: boolean;
}

const CODE_COPY: Readonly<Record<string, ImportFailure>> = {
  CANVA_EXPORT_TIMEOUT: {
    message:
      "The export took too long. Try again, or pick a single page of a long design.",
    retryable: true,
  },
  CANVA_DESIGN_INVALID: {
    message: "That design can't be exported. Pick another design.",
    retryable: false,
  },
  CANVA_DESIGN_UNAVAILABLE: {
    message:
      "That design isn't available to this Canva connection any more. Pick another.",
    retryable: false,
  },
  CANVA_RATE_LIMITED: {
    message:
      "Canva is limiting requests right now. Wait a minute, then try again.",
    retryable: true,
  },
  CANVA_UNAVAILABLE: {
    message: "Canva isn't answering right now. Try again in a moment.",
    retryable: true,
  },
  FIGMA_URL_INVALID: {
    message:
      "That isn't a Figma file link. Copy the link from Figma's Share menu.",
    retryable: false,
  },
  FIGMA_FRAME_INVALID: {
    message: "That frame can't be rendered. Pick another frame.",
    retryable: false,
  },
  FIGMA_FRAME_NOT_FOUND: {
    message: "That frame is no longer in the file. Paste the link again.",
    retryable: false,
  },
  FIGMA_RENDER_FAILED: {
    message: "Figma couldn't render that frame. Try again.",
    retryable: true,
  },
  FIGMA_FILE_UNAVAILABLE: {
    message:
      "This Figma connection can't open that file. Ask for access to it in Figma, or pick another file.",
    retryable: false,
  },
};

/**
 * A failed list, export or import in plain words. Known codes have their own
 * copy; a 504 or 502 without one is still worth retrying; anything else keeps
 * the server's message.
 */
export function importFailure(e: unknown): ImportFailure {
  if (e instanceof ConnectionsError) {
    const known = CODE_COPY[e.code];
    if (known) return known;
    if (e.status === 504) return CODE_COPY.CANVA_EXPORT_TIMEOUT;
    if (e.status === 502)
      return {
        message: "The export failed on the provider's side. Try again.",
        retryable: true,
      };
  }
  return {
    message: e instanceof Error ? e.message : "The import failed.",
    retryable: false,
  };
}
