import { LibraryTemplateCard } from "./library-template-card";
import { TEMPLATE_GRID_CLASS } from "@/campaigns/constants/template-selector";
import {
  LIBRARY_EMAIL_TEMPLATES,
  type LibraryEmailTemplate,
} from "@/templates";

interface LibraryTemplateGridProps {
  usePending: boolean;
  onPreview: (template: LibraryEmailTemplate) => void;
  onUse: (template: LibraryEmailTemplate) => void;
}

/** Built-in starter templates, shown when the workspace has none yet. */
export function LibraryTemplateGrid({
  usePending,
  onPreview,
  onUse,
}: LibraryTemplateGridProps) {
  return (
    <div className="space-y-5">
      <div className={TEMPLATE_GRID_CLASS}>
        {LIBRARY_EMAIL_TEMPLATES.map((tpl) => (
          <LibraryTemplateCard
            key={tpl.id}
            template={tpl}
            usePending={usePending}
            onPreview={onPreview}
            onUse={onUse}
          />
        ))}
      </div>
    </div>
  );
}
