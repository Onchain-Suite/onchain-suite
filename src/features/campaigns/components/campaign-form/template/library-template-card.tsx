import {
  MoreVerticalIcon,
  Search01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { memo } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { TemplateThumb } from "./template-thumb";
import {
  type LibraryEmailTemplate,
  ONCHAIN_VARIABLE_SAMPLES,
  renderMergeTags,
} from "@/templates";

interface LibraryTemplateCardProps {
  template: LibraryEmailTemplate;
  usePending: boolean;
  onPreview: (template: LibraryEmailTemplate) => void;
  onUse: (template: LibraryEmailTemplate) => void;
}

function LibraryTemplateCardImpl({
  template: tpl,
  usePending,
  onPreview,
  onUse,
}: LibraryTemplateCardProps) {
  return (
    <div className="group overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:border-muted-foreground/30 hover:shadow-lg">
      <div className="relative aspect-[4/5] overflow-hidden bg-email-canvas">
        <TemplateThumb
          html={renderMergeTags(tpl.html, ONCHAIN_VARIABLE_SAMPLES)}
          title={`Starter template ${tpl.name}`}
        />
        <span className="absolute right-3 top-3 rounded-full bg-primary/90 px-2 py-0.5 text-[10px] font-medium text-primary-foreground shadow-sm">
          {tpl.category}
        </span>
      </div>
      <div className="flex items-center gap-2 border-t border-border px-3 py-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-foreground">
            {tpl.name}
          </h3>
          <p className="truncate text-xs text-muted-foreground">
            {tpl.description}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 rounded-lg"
              aria-label={`Options for ${tpl.name}`}
            >
              <Icon icon={MoreVerticalIcon} className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onPreview(tpl)}>
              <Icon icon={Search01Icon} className="h-4 w-4" />
              Preview
            </DropdownMenuItem>
            <DropdownMenuItem disabled={usePending} onClick={() => onUse(tpl)}>
              <Icon icon={Tick02Icon} className="h-4 w-4" />
              Use template
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export const LibraryTemplateCard = memo(LibraryTemplateCardImpl);
