"use client";

import {
  ArrowLeft02Icon,
  PlusSignIcon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Icon } from "@/components/common";

import { DescribeLoopDialog } from "../components/describe-loop-dialog";
import { LoopStartCard } from "../components/loop-start-card";
import { LoopGroupSection } from "../components/new-loop/loop-group-section";
import {
  LOOP_GROUPS,
  NEW_LOOP_COPY,
  NEW_LOOP_SCRATCH_HREF,
} from "../constants/new-loop";
import { useStartProtocolLoop } from "../hooks/use-start-protocol-loop";

/**
 * New Loop (2.7): describe it, start from scratch, or pick one of the standard
 * Loops, grouped by what they are for. Each standard Loop creates a real draft
 * with its steps and emails already written, and opens it in the builder.
 */
export function NewAutomationPage() {
  const router = useRouter();
  const [describeOpen, setDescribeOpen] = useState(false);
  const { start, pending, busy } = useStartProtocolLoop();

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-6">
      <Link
        href="/automations"
        className="inline-flex items-center gap-1.5 self-start rounded-sm text-sm text-ink-secondary transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
      >
        <Icon icon={ArrowLeft02Icon} className="size-4" />
        Loops
      </Link>

      <header className="text-center">
        <h1 className="text-[26px] font-semibold tracking-[-0.4px] text-foreground">
          New Loop
        </h1>
        <p className="mt-1.5 text-[15px] text-ink-secondary">
          {NEW_LOOP_COPY.subtitle}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <LoopStartCard
          tone="feature"
          size="large"
          icon={SparklesIcon}
          title={NEW_LOOP_COPY.describe.title}
          description={NEW_LOOP_COPY.describe.description}
          disabled={busy}
          onClick={() => setDescribeOpen(true)}
        />
        <LoopStartCard
          tone="muted"
          size="large"
          icon={PlusSignIcon}
          title={NEW_LOOP_COPY.scratch.title}
          description={NEW_LOOP_COPY.scratch.description}
          disabled={busy}
          onClick={() => router.push(NEW_LOOP_SCRATCH_HREF)}
        />
      </div>

      {LOOP_GROUPS.map((group) => (
        <LoopGroupSection
          key={group.family.id}
          label={group.family.label}
          familyId={group.family.id}
          plays={group.plays}
          pending={pending}
          onStart={start}
        />
      ))}

      <DescribeLoopDialog open={describeOpen} onOpenChange={setDescribeOpen} />
    </div>
  );
}

export default NewAutomationPage;
