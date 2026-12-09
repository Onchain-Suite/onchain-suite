"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import type { EmailLayout } from "@/transactional/contracts";
import { useLayoutActions } from "@/transactional/hooks/use-layouts";
import {
  layoutProblem,
  previewLayout,
  STARTER_LAYOUT_HTML,
} from "@/transactional/utils/layouts";

export interface LayoutDialogProps {
  /** The layout to edit, `"new"` for a new one, null when closed. */
  layout: EmailLayout | "new" | null;
  onClose: () => void;
}

/** Name and HTML on the left, a sandboxed preview on the right (draft T3). */
export function LayoutDialog({ layout, onClose }: LayoutDialogProps) {
  const { save, remove } = useLayoutActions();
  const existing = layout && layout !== "new" ? layout : null;
  const [name, setName] = useState("");
  const [html, setHtml] = useState(STARTER_LAYOUT_HTML);

  useEffect(() => {
    if (!layout) return;
    setName(existing?.name ?? "");
    setHtml(existing?.html ?? STARTER_LAYOUT_HTML);
  }, [layout, existing]);

  const problem = layoutProblem(name, html);
  const busy = save.isPending || remove.isPending;

  return (
    <Dialog
      open={layout !== null}
      onOpenChange={(o) => !o && !busy && onClose()}
    >
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{existing ? "Edit layout" : "New layout"}</DialogTitle>
          <DialogDescription>
            Shared HTML around a template&apos;s HTML part. Put{" "}
            <code className="font-mono">{"{{{ content }}}"}</code> where the
            template goes.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="layout-name">Name</Label>
              <Input
                id="layout-name"
                value={name}
                placeholder="Brand default"
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="layout-html">HTML</Label>
              <Textarea
                id="layout-html"
                rows={14}
                spellCheck={false}
                className="font-mono text-[12px]"
                value={html}
                onChange={(e) => setHtml(e.target.value)}
              />
              <p className="text-[12px] text-ink-tertiary">
                Inline styles work in every inbox. Template tags are filled at
                send time.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Preview</span>
            <iframe
              title="Layout preview"
              sandbox=""
              srcDoc={previewLayout(html)}
              className="h-full min-h-[320px] w-full rounded-lg border border-line-subtle bg-white"
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          {existing ? (
            <Button
              variant="ghost"
              disabled={busy}
              className="mr-auto"
              onClick={() => remove.mutate(existing.id, { onSuccess: onClose })}
            >
              Remove
            </Button>
          ) : null}
          <Button variant="outline" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={Boolean(problem) || busy}
            title={problem ?? undefined}
            onClick={() =>
              save.mutate(
                {
                  id: existing?.id ?? null,
                  input: { name: name.trim(), html },
                },
                { onSuccess: onClose }
              )
            }
          >
            {save.isPending ? "Saving…" : "Save layout"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
