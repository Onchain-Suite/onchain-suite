import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import type { ConversionKind } from "@/features/intelligence/types/query";

interface NameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: ConversionKind;
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
}

/** Names a report, segment or campaign before it is created. */
export function NameDialog({
  open,
  onOpenChange,
  kind,
  value,
  onValueChange,
  onSubmit,
}: NameDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>
            {kind === "report"
              ? "Save report"
              : kind === "segment"
                ? "Create segment"
                : "Create campaign"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <Input
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            placeholder={
              kind === "campaign" ? "Campaign subject (optional)" : "Name"
            }
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") onSubmit();
            }}
          />

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={onSubmit}
              disabled={kind !== "campaign" && value.trim().length === 0}
            >
              Confirm
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
