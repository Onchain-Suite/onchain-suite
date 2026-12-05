"use client";

import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  BookOpen01Icon,
  File01Icon,
} from "@hugeicons/core-free-icons";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { hugeicon } from "@/components/common";

import { BookLeaves } from "@/features/website/onchain-suite/components/retention-playbook/book/book-leaves";
import {
  buildSheets,
  type Segment,
  toSegments,
} from "@/features/website/onchain-suite/components/retention-playbook/book/book-sheets";
import type { ViewerPart } from "@/features/website/onchain-suite/components/retention-playbook/book/book-types";
import { useBookLayout } from "@/features/website/onchain-suite/components/retention-playbook/book/use-book-layout";
import { useBookMode } from "@/features/website/onchain-suite/components/retention-playbook/book/use-book-mode";
import {
  spreadCount,
  spreadOf,
  spreadPages,
  step,
} from "@/features/website/onchain-suite/utils/book-spread";

const ArrowLeftIcon = hugeicon(ArrowLeft01Icon, "ArrowLeftIcon");
const ArrowRightIcon = hugeicon(ArrowRight01Icon, "ArrowRightIcon");
const BookOpenIcon = hugeicon(BookOpen01Icon, "BookOpenIcon");
const DocumentTextIcon = hugeicon(File01Icon, "DocumentTextIcon");

/** #page-3 opens the book at its third page; pages are counted from 1. */
function pageFromHash(count: number): number {
  const m = /^#page-(\d+)$/.exec(window.location.hash);
  if (!m) return 0;
  return Math.min(Math.max(Number(m[1]) - 1, 0), count - 1);
}

function setView(view: "book" | "page") {
  document.documentElement.dataset.rpView = view;
  const url = new URL(window.location.href);
  if (view === "page") url.searchParams.set("view", "page");
  else url.searchParams.delete("view");
  window.history.replaceState(null, "", url);
}

/**
 * Turns the pages of a strategy book. Fixed pages arrive rendered from the
 * server; a section's items are measured here and laid out across as many
 * pages as they need. Turning forward lifts the open page from its right edge
 * and lays it over to the left, the way a book page turns.
 */
export function BookViewer({
  parts,
  title,
  endpaper,
}: {
  parts: ViewerPart[];
  /** The strategy's title: the running head and the page announcement. */
  title: string;
  /** Inside the front cover: the left of the first spread, under the leaves. */
  endpaper?: ReactNode;
}) {
  const head = `${title} · OnchainSuite`;
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const column = useRef<HTMLDivElement>(null);
  const mode = useBookMode();
  const layout = useBookLayout(stage, box, column);

  const segments = useMemo(() => toSegments(parts), [parts]);
  const runs = useMemo(
    () =>
      segments.filter(
        (s): s is Extract<Segment, { kind: "run" }> => s.kind === "run"
      ),
    [segments]
  );
  const sheets = useMemo(
    () => buildSheets(segments, layout, title),
    [segments, layout, title]
  );

  const count = sheets.length;
  const [index, setIndex] = useState(0);
  const pageEls = useRef<(HTMLDivElement | null)[]>([]);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const pageRef = useCallback((page: number, el: HTMLDivElement | null) => {
    pageEls.current[page] = el;
  }, []);

  // What is open: one page, or the two pages of a spread.
  const spread = spreadOf(index);
  const open =
    mode === "spread"
      ? spreadPages(spread, count)
      : { left: null, right: index };
  const atStart = mode === "spread" ? spread === 0 : index === 0;
  const atEnd =
    mode === "spread" ? spread === spreadCount(count) - 1 : index === count - 1;

  const go = useCallback(
    (to: number, focus = true) => {
      const next = Math.min(Math.max(to, 0), count - 1);
      setIndex(next);
      window.history.replaceState(null, "", `#page-${next + 1}`);
      if (focus) pageEls.current[next]?.focus({ preventScroll: true });
    },
    [count]
  );
  const turn = useCallback(
    (dir: 1 | -1, focus = true) => go(step(index, dir, mode, count), focus),
    [go, index, mode, count]
  );

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("view") === "page") {
      document.documentElement.dataset.rpView = "page";
    }
    setIndex(pageFromHash(count));
    // The contents page links to #page-N, so follow the hash when it changes.
    const onHash = () => setIndex(pageFromHash(count));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [count]);

  // The hand-drawn diagrams draw as their page opens. The Annotator only
  // watches what was on the page when it mounted, and the book lays its pages
  // out again after measuring, so the open pages are marked here.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      for (const page of [open.left, open.right]) {
        if (page === null) continue;
        pageEls.current[page]
          ?.querySelectorAll("[data-draw]:not(.is-drawn)")
          .forEach((el) => el.classList.add("is-drawn"));
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [open.left, open.right, sheets, mode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.documentElement.dataset.rpView === "page") return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable]")) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const dir: Record<string, 1 | -1> = {
        ArrowRight: 1,
        PageDown: 1,
        ArrowLeft: -1,
        PageUp: -1,
      };
      if (e.key in dir) {
        e.preventDefault();
        turn(dir[e.key]);
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        go(e.key === "Home" ? 0 : count - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, go, turn]);

  return (
    <div className="rp-book" aria-roledescription="book">
      <div
        ref={stage}
        className="rp-bk-stage"
        data-mode={mode}
        style={{
          ["--rp-bk-left" as string]: Math.min(
            mode === "spread" ? spread : index,
            6
          ),
          ["--rp-bk-right" as string]: Math.min(
            mode === "spread"
              ? spreadCount(count) - spread - 1
              : count - index - 1,
            6
          ),
        }}
        onPointerDown={(e) => {
          swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s || e.pointerType === "mouse") return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) {
            turn(dx < 0 ? 1 : -1, false);
          }
        }}
      >
        {/* A hidden page the same size as the real ones: its empty flow area
            is what one page holds, and the column under it measures items. */}
        <div className="rp-bk-sheet rp-bk-probe" aria-hidden="true" inert>
          <div className="rp-bk-page">
            <p className="rp-bk-head">{head}</p>
            <div className="rp-chapter rp-bk-body rp-bk-body-flow">
              <div className="rp-bk-flow" ref={box} />
              <div className="rp-bk-measure" ref={column}>
                {runs.map((run) => (
                  <div key={run.key} data-flow="">
                    {run.items.map((it) => (
                      <div
                        key={it.key}
                        data-item=""
                        data-heading={it.heading ? "" : undefined}
                      >
                        {it.node}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {mode === "spread" && endpaper && (
          <div className="rp-bk-endpaper" aria-hidden="true">
            {endpaper}
          </div>
        )}
        <BookLeaves sheets={sheets} mode={mode} at={index} pageRef={pageRef} />
      </div>

      <div className="rp-bk-bar">
        <button
          type="button"
          className="rp-bk-turn"
          onClick={() => turn(-1)}
          disabled={atStart}
          aria-label="Previous page"
        >
          <ArrowLeftIcon className="rp-icon-sm" aria-hidden="true" />
        </button>
        <a href="#page-2" className="rp-bk-contents">
          <BookOpenIcon className="rp-icon-sm" aria-hidden="true" />
          Contents
        </a>
        <p className="rp-bk-count" aria-live="polite">
          <span className="sr-only">{title}, </span>
          {open.left !== null && open.right !== null
            ? `Pages ${open.left + 1} and ${open.right + 1} of ${count}`
            : `Page ${(open.right ?? open.left ?? 0) + 1} of ${count}`}
        </p>
        <button
          type="button"
          className="rp-bk-view"
          onClick={() => setView("page")}
        >
          <DocumentTextIcon className="rp-icon-sm" aria-hidden="true" />
          Read as one page
        </button>
        <button
          type="button"
          className="rp-bk-turn"
          onClick={() => turn(1)}
          disabled={atEnd}
          aria-label="Next page"
        >
          <ArrowRightIcon className="rp-icon-sm" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** On the one-page view: the way back into the book. */
export function BackToBook() {
  return (
    <button
      type="button"
      className="btn lg rp-bk-reopen"
      onClick={() => {
        setView("book");
        window.scrollTo({ top: 0 });
      }}
    >
      <BookOpenIcon className="rp-icon-sm" aria-hidden="true" />
      Read as a book
    </button>
  );
}
