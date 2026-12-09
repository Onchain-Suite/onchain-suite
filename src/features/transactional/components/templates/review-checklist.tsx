"use client";

import {
  Alert02Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import { memo } from "react";

import { Icon } from "@/components/common";

import { cn } from "@/lib/utils";

import type { CheckState, ReviewCheck } from "@/transactional/utils/review";
import { DOMAINS_HREF } from "@/transactional/utils/routes";

const ICON: Record<CheckState, typeof CheckmarkCircle02Icon> = {
  pass: CheckmarkCircle02Icon,
  warn: Alert02Icon,
  fail: CancelCircleIcon,
};

const TONE: Record<CheckState, string> = {
  pass: "text-success",
  warn: "text-warning",
  fail: "text-error",
};

export interface ReviewChecklistProps {
  checks: ReviewCheck[];
}

/** The deliverability checklist under the preview (2.7 demo). Advice only. */
export const ReviewChecklist = memo(function ReviewChecklist({
  checks,
}: ReviewChecklistProps) {
  const clean = checks.every((c) => c.state === "pass");
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-foreground">Review</h3>
      <ul
        className="flex flex-col gap-1.5"
        aria-label="Deliverability checklist"
      >
        {checks.map((c) => (
          <li key={c.id} className="flex items-start gap-2 text-[12.5px]">
            <Icon
              icon={ICON[c.state]}
              className={cn("mt-0.5 size-3.5 shrink-0", TONE[c.state])}
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className="text-foreground">{c.label}</span>
              <span className="sr-only">
                {c.state === "pass"
                  ? ": passes"
                  : c.state === "warn"
                    ? ": check this"
                    : ": fix this"}
              </span>
              {c.detail ? (
                <span className="block text-ink-tertiary">
                  {c.detail}
                  {c.id === "domain" ? (
                    <>
                      {" "}
                      <Link
                        href={DOMAINS_HREF}
                        className="text-link hover:underline"
                      >
                        Verify it
                      </Link>
                    </>
                  ) : null}
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      {clean ? (
        <p className="mt-2 text-[12.5px] text-ink-tertiary">
          Neutral and complete. Ready to publish.
        </p>
      ) : null}
    </div>
  );
});
