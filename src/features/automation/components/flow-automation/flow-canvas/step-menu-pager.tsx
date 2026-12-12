"use client";

import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import type { PageModel } from "@/automation/utils/step-menu";

const ChevronLeftIcon = hugeicon(ArrowLeft01Icon, "ChevronLeftIcon");
const ChevronRightIcon = hugeicon(ArrowRight01Icon, "ChevronRightIcon");

interface StepMenuPagerProps {
  pages: PageModel;
  total: number;
  onPage: (page: number) => void;
}

/** Previous / next and the "1-6 of 14" count under a paged menu. */
export function StepMenuPager({ pages, total, onPage }: StepMenuPagerProps) {
  return (
    <div className="ab-menu__pager">
      <button
        type="button"
        className="ab-menu__pagebtn"
        onClick={() => onPage(pages.page - 1)}
        disabled={pages.page === 0}
        aria-label="Previous page"
      >
        <ChevronLeftIcon aria-hidden="true" />
      </button>
      <span className="ab-menu__pagecount" aria-live="polite">
        {pages.pageStart + 1}-{pages.pageEnd} of {total}
      </span>
      <button
        type="button"
        className="ab-menu__pagebtn"
        onClick={() => onPage(pages.page + 1)}
        disabled={pages.page >= pages.pageCount - 1}
        aria-label="Next page"
      >
        <ChevronRightIcon aria-hidden="true" />
      </button>
    </div>
  );
}
