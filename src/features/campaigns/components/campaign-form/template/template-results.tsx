import { Button } from "@/components/ui/button";

import { LibraryTemplateGrid } from "./library-template-grid";
import { TemplatesEmptyState } from "./templates-empty-state";
import type { TabMode } from "@/campaigns/types/template-selector";
import type { LibraryEmailTemplate } from "@/templates";

interface TemplateResultsStateProps {
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  hasSearch: boolean;
  tab: TabMode;
  starterPending: boolean;
  onRetry: () => void;
  onCreateEditor?: () => void;
  onPreviewStarter: (template: LibraryEmailTemplate) => void;
  onUseStarter: (template: LibraryEmailTemplate) => void;
}

/**
 * The non-list outcomes of the template query: loading, error and the empty
 * states. Returns null when there are rows to show.
 */
export function TemplateResultsState({
  isLoading,
  isError,
  isEmpty,
  hasSearch,
  tab,
  starterPending,
  onRetry,
  onCreateEditor,
  onPreviewStarter,
  onUseStarter,
}: TemplateResultsStateProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
        Loading templates...
      </div>
    );
  }
  if (isError) {
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center">
        <div className="text-sm text-muted-foreground">
          Failed to load templates.
        </div>
        <div className="mt-4 flex justify-center">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            onClick={onRetry}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }
  if (!isEmpty) return null;
  if (hasSearch) {
    return (
      <TemplatesEmptyState
        title="No templates match your search"
        description="Try a different keyword or clear the search to see all templates."
      />
    );
  }
  if (tab === "library") {
    return (
      <LibraryTemplateGrid
        usePending={starterPending}
        onPreview={onPreviewStarter}
        onUse={onUseStarter}
      />
    );
  }
  return (
    <TemplatesEmptyState
      title="No saved templates yet"
      description="Create your first template to reuse it across campaigns."
      onCreate={onCreateEditor}
    />
  );
}
