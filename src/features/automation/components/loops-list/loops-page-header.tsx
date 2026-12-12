"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";
import Link from "next/link";

import { hugeicon } from "@/components/common";
import { PageHeader } from "@/components/page/page-header";
import { Button } from "@/components/ui/button";

import { LoopsAnswerLine } from "./loops-answer-line";
import { LOOPS_DEFAULT_DESCRIPTION } from "@/automation/constants/loops-list";
import { useLoopsOverview } from "@/automation/hooks/use-loops-overview";

const NewGlyph = hugeicon(PlusSignIcon, "NewGlyph");

interface LoopsPageHeaderProps {
  /** False while the Stats view is up: the org-wide reads stand down. */
  enabled: boolean;
  /** First run: no sentence about Loops that do not exist. */
  hideDescription: boolean;
}

/** The title, one sentence on what is live and what it did, and New Loop. */
export function LoopsPageHeader({
  enabled,
  hideDescription,
}: LoopsPageHeaderProps) {
  const { metrics: m, counts } = useLoopsOverview(enabled);
  const description = m ? (
    <LoopsAnswerLine
      live={m.active}
      entries={m.entries + (m.optInEmailsSent ?? 0)}
      conversions={m.conversions}
      paused={counts?.paused}
    />
  ) : (
    LOOPS_DEFAULT_DESCRIPTION
  );
  return (
    <PageHeader
      title="Loops"
      description={hideDescription ? undefined : description}
      actions={
        <Button asChild>
          <Link href="/automations/new">
            <NewGlyph className="mr-1.5 size-4" />
            New Loop
          </Link>
        </Button>
      }
    />
  );
}
