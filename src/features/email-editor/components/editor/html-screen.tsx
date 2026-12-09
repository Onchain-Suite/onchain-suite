"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";

import { EditorIcon } from "../editor-icon";
import {
  CLIP_WARN_BYTES,
  GMAIL_CLIP_BYTES,
  kb,
} from "@/email-editor/utils/render-email";

/*
 * A full-screen surface for reading and editing raw email HTML.
 *
 * Import HTML and View HTML used to be a nine-row <textarea> cramped into a
 * centred dialog, for a whole email. The HTML of a real email is the thing
 * being worked on, so it gets the whole window, split in two: the raw HTML on
 * the left and a live rendered preview of it on the right, with a draggable
 * divider to trade space between them. It portals above the editor (a fixed
 * overlay itself) and traps focus (Radix Dialog), so Escape and the close
 * controls land here.
 */

/** Left-pane share of the split: clamped so neither pane collapses. */
const MIN_RATIO = 0.2;
const MAX_RATIO = 0.8;
/** Arrow-key nudge, as a fraction of the width. */
const RATIO_STEP = 0.02;
/** Remembers the last divider position across opens, best-effort. */
const RATIO_STORAGE_KEY = "ocs.email-editor.html-split-ratio";

const clampRatio = (n: number) => Math.min(MAX_RATIO, Math.max(MIN_RATIO, n));

/**
 * Gmail's 102 KB meter, shared by the top bar's reading and the HTML surfaces.
 * Green up to the warning mark, orange past it, a hard flag once Gmail clips.
 */
export function SizeMeter({ bytes }: { bytes: number }) {
  const state =
    bytes > GMAIL_CLIP_BYTES
      ? " is-bad"
      : bytes > CLIP_WARN_BYTES
        ? " is-warn"
        : "";
  return (
    <span
      className={`eed-size${state}`}
      title="Gmail clips emails over 102 KB and hides the rest, including the footer."
    >
      <span className="eed-size__bar" aria-hidden="true">
        <span
          style={{
            width: `${Math.min(100, (bytes / GMAIL_CLIP_BYTES) * 100)}%`,
          }}
        />
      </span>
      {bytes > GMAIL_CLIP_BYTES
        ? `${kb(bytes)}: over Gmail's 102 KB limit`
        : `${kb(bytes)} of 102 KB`}
    </span>
  );
}

export interface HtmlScreenProps {
  title: string;
  intro: ReactNode;
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  ariaLabel: string;
  placeholder?: string;
  status?: ReactNode;
  actions: ReactNode;
  open: boolean;
  onClose: () => void;
}

export function HtmlScreen({
  title,
  intro,
  value,
  onChange,
  readOnly,
  ariaLabel,
  placeholder,
  status,
  actions,
  open,
  onClose,
}: HtmlScreenProps) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const splitRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(0.5);
  // Below this the panes stack so neither is squeezed to an unreadable sliver;
  // the full-screen surface fills the viewport, so a viewport query is exact.
  const [stacked, setStacked] = useState(false);

  // Restore the remembered divider position once, on the client only (an
  // initialiser would run during SSR and read a storage that isn't there).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RATIO_STORAGE_KEY);
      const n = raw ? Number.parseFloat(raw) : NaN;
      if (Number.isFinite(n)) setRatio(clampRatio(n));
    } catch {
      /* private mode, disabled storage: keep the default split. */
    }
  }, []);

  // Persist each new position, best-effort. A throwing setItem must not break
  // dragging, so it is swallowed.
  useEffect(() => {
    try {
      window.localStorage.setItem(RATIO_STORAGE_KEY, String(ratio));
    } catch {
      /* ignore */
    }
  }, [ratio]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const sync = () => setStacked(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Drag the divider: track the pointer against the split's own box so the
  // ratio is exact at any window size. Listeners live on the window so a fast
  // drag that outruns the 7px handle still tracks.
  const onDividerPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const move = (ev: PointerEvent) => {
      const box = splitRef.current?.getBoundingClientRect();
      if (!box || box.width === 0) return;
      setRatio(clampRatio((ev.clientX - box.left) / box.width));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const onDividerKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") setRatio((r) => clampRatio(r - RATIO_STEP));
    else if (e.key === "ArrowRight")
      setRatio((r) => clampRatio(r + RATIO_STEP));
    else if (e.key === "Home") setRatio(MIN_RATIO);
    else if (e.key === "End") setRatio(MAX_RATIO);
    else return;
    e.preventDefault();
  };

  // A render lags the keystrokes while typing in Import; letting the preview
  // fall a tick behind keeps the textarea responsive on a big paste.
  const previewHtml = useDeferredValue(value);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogPortal>
        <DialogOverlay className="z-[60]" />
        <DialogPrimitive.Content
          data-slot="html-screen"
          className="bg-background fixed inset-0 z-[60] flex flex-col outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
          // The code is the point of the screen, so the cursor starts in it.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            taRef.current?.focus();
          }}
        >
          <div className="border-border flex items-start justify-between gap-4 border-b px-6 py-4">
            <div className="min-w-0">
              <DialogTitle className="text-foreground text-base font-semibold">
                {title}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground mt-1 max-w-3xl text-sm">
                {intro}
              </DialogDescription>
            </div>
            <DialogPrimitive.Close
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring -mr-1 shrink-0 rounded-md p-1 transition-colors focus-visible:ring-2 focus-visible:outline-none"
              aria-label="Close"
            >
              <EditorIcon name="x" size={18} />
            </DialogPrimitive.Close>
          </div>

          <div
            ref={splitRef}
            className={`eed-htmlsplit${stacked ? " is-stacked" : ""}`}
          >
            <div
              className="eed-htmlsplit__pane"
              style={stacked ? undefined : { flexBasis: `${ratio * 100}%` }}
            >
              <textarea
                ref={taRef}
                className="eed-code eed-htmlsplit__code"
                aria-label={ariaLabel}
                value={value}
                readOnly={readOnly}
                spellCheck={false}
                placeholder={placeholder}
                onChange={
                  onChange ? (e) => onChange(e.target.value) : undefined
                }
              />
            </div>

            {!stacked && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize code and preview"
                aria-valuenow={Math.round(ratio * 100)}
                aria-valuemin={Math.round(MIN_RATIO * 100)}
                aria-valuemax={Math.round(MAX_RATIO * 100)}
                tabIndex={0}
                className="eed-htmlsplit__divider"
                onPointerDown={onDividerPointerDown}
                onKeyDown={onDividerKeyDown}
                onDoubleClick={() => setRatio(0.5)}
              />
            )}

            <div
              className="eed-htmlsplit__pane eed-htmlsplit__preview"
              style={
                stacked ? undefined : { flexBasis: `${(1 - ratio) * 100}%` }
              }
            >
              {/* No scripts run here: the sandbox drops them even if the HTML carries any. */}
              <iframe
                title="Email preview"
                className="eed-htmlsplit__frame"
                srcDoc={previewHtml}
                sandbox="allow-same-origin"
              />
            </div>
          </div>

          <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4">
            <div className="flex flex-wrap items-center gap-3">{status}</div>
            <div className="flex flex-wrap items-center gap-2">{actions}</div>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
