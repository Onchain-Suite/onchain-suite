"use client";

import {
  CheckmarkCircle02Icon,
  File01Icon,
  InformationCircleIcon,
} from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Badge } from "@/components/reui/badge";

import { CatalogCard } from "../directory/catalog-card";
import { SourceMark } from "../sources/source-visuals";
import type { Migration } from "@/integrations/types/sources";
import type { MigrationCoverage } from "@/integrations/utils/sources";

interface CoverageDisplay {
  label: string;
  icon: typeof File01Icon;
  tone: string;
}

const COVERAGE: Record<MigrationCoverage, CoverageDisplay> = {
  full: {
    label: "Everything comes across",
    icon: CheckmarkCircle02Icon,
    tone: "text-success",
  },
  partial: {
    label: "Some data stays behind",
    icon: InformationCircleIcon,
    tone: "text-ink-tertiary",
  },
  file: {
    label: "Comes in as a CSV export",
    icon: File01Icon,
    tone: "text-ink-tertiary",
  },
};

export interface MigrationCardProps {
  migration: Migration;
  categoryLabel: string;
  coverage: MigrationCoverage;
  connected: boolean;
  onOpen: (migration: Migration) => void;
}

/**
 * One tool you can migrate from, laid out like a source card next door. It
 * says what comes across, and whether anything stays behind, before anything
 * starts: someone leaving a tool already knows which tool, what they need to
 * know is what they lose. Only a connected importer gets a state badge; a tool
 * with nothing connected has no state worth a badge.
 */
export function MigrationCard({
  migration,
  categoryLabel,
  coverage,
  connected,
  onOpen,
}: MigrationCardProps) {
  const base = COVERAGE[coverage];
  const c =
    coverage === "file" && migration.fileExport
      ? { ...base, label: migration.fileExport.label }
      : base;
  return (
    <CatalogCard
      mark={<SourceMark source={migration} variant="tile" />}
      status={
        connected ? <Badge variant="success-light">Connected</Badge> : null
      }
      title={migration.name}
      subtitle={migration.domain ?? categoryLabel}
      description={migration.brings}
      onOpen={() => onOpen(migration)}
      footer={
        <>
          <span
            className={`inline-flex min-w-0 items-center gap-1 text-xs font-medium ${c.tone}`}
          >
            <Icon icon={c.icon} className="size-3.5 shrink-0" />
            {c.label}
          </span>
          {categoryLabel ? (
            <Badge variant="outline">{categoryLabel}</Badge>
          ) : null}
        </>
      }
    />
  );
}
