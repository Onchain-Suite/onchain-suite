"use client";

import { Search01Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { FilterChips } from "@/components/page/filter-chips";

import { useLoopsOverview } from "@/automation/hooks/use-loops-overview";
import { useLoopsParams } from "@/automation/hooks/use-loops-params";
import { useLoopsSearch } from "@/automation/hooks/use-loops-search";

/** Search and the status filters; both live in the URL. */
export function LoopsToolbar() {
  const { draft, setDraft } = useLoopsSearch();
  const { filter, setFilter } = useLoopsParams();
  const { chips } = useLoopsOverview(true);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="relative">
        <span className="sr-only">Search Loops</span>
        <Icon
          icon={Search01Icon}
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-tertiary"
        />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Search Loops..."
          className="h-9 w-64 rounded-lg border border-line-subtle bg-card pr-3 pl-9 text-sm text-foreground outline-none placeholder:text-ink-tertiary focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      </label>
      <FilterChips
        label="Filter Loops by status"
        chips={chips}
        value={filter}
        onChange={setFilter}
      />
    </div>
  );
}
