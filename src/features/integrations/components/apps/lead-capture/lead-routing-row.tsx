"use client";

import { memo, type ReactNode, useState } from "react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { LeadRoutingBody } from "@/integrations/contracts";
import type { ListOption } from "@/integrations/hooks/use-list-options";
import { parseTags } from "@/integrations/utils/lead-ads";
import { routingTagsError } from "@/integrations/utils/lead-routing";

const NO_LIST = "__none";

export interface LeadRoutingRowProps {
  /** The rule's id (form id, event type id), handed back to `onSave` so one
   *  stable callback serves every row. */
  id: string;
  /** What the rule is for: a lead form, an event type, "Every booking". */
  title: string;
  /** One line under the title: counts, the Page, a status. */
  detail?: ReactNode;
  rule: LeadRoutingBody;
  lists: readonly ListOption[];
  onSave: (id: string, body: LeadRoutingBody) => void;
  /** Extra controls under the row, across its full width (Meta's consent
   *  switch). Pass a stable element, or the row's memo is wasted. */
  footer?: ReactNode;
}

/**
 * One routing rule as a row: what it is for, then the list its leads join
 * and their tags. A list saves on pick; tags save on blur or Enter, only when
 * they changed and are within the backend's limits. Shared by Google Lead
 * Ads forms, Meta Lead Ads forms and Calendly event types.
 */
export const LeadRoutingRow = memo(function LeadRoutingRow({
  id,
  title,
  detail,
  rule,
  lists,
  onSave,
  footer,
}: LeadRoutingRowProps) {
  const savedTags = rule.tags.join(", ");
  const [tags, setTags] = useState(savedTags);
  // A save (or a rollback) moves the saved tags: follow them, during render
  // rather than in an effect, so the input never shows a stale value.
  const [seen, setSeen] = useState(savedTags);
  if (seen !== savedTags) {
    setSeen(savedTags);
    setTags(savedTags);
  }

  const commitTags = () => {
    const next = parseTags(tags);
    if (next.join(",") === rule.tags.join(",")) return;
    const error = routingTagsError(next);
    if (error) {
      toast.error(error);
      return;
    }
    onSave(id, { listId: rule.listId, tags: next });
  };

  return (
    <li className="grid gap-2 border-b border-line-subtle px-3 py-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_180px_180px] sm:items-center sm:gap-3">
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-foreground">
          {title}
        </div>
        {detail ? (
          <div className="text-xs text-muted-foreground">{detail}</div>
        ) : null}
      </div>
      <Select
        value={rule.listId ?? NO_LIST}
        onValueChange={(v) =>
          onSave(id, { listId: v === NO_LIST ? null : v, tags: rule.tags })
        }
      >
        <SelectTrigger
          size="sm"
          aria-label={`List for ${title}`}
          className="w-full"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_LIST}>No list</SelectItem>
          {lists.map((l) => (
            <SelectItem key={l.id} value={l.id}>
              {l.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        aria-label={`Tags for ${title}`}
        placeholder="Tags, comma separated"
        className="h-8"
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        onBlur={commitTags}
        onKeyDown={(e) => {
          if (e.key === "Enter") commitTags();
        }}
      />
      {footer ? <div className="sm:col-span-3">{footer}</div> : null}
    </li>
  );
});
