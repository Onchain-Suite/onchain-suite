import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { useRouter } from "next/navigation";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import type { SegmentResult } from "@/features/intelligence/types/query";

const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");

interface SegmentResultDialogProps {
  /** The created segment; the dialog is open while this is set. */
  result: SegmentResult | null;
  onClose: () => void;
  setActiveTab: (tab: string) => void;
}

/** Confirms a created segment and offers where to go next. */
export function SegmentResultDialog({
  result,
  onClose,
  setActiveTab,
}: SegmentResultDialogProps) {
  const router = useRouter();

  return (
    <Dialog
      open={result !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Segment created</DialogTitle>
        </DialogHeader>
        {result ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-success/25 bg-success-bg p-3">
              <CheckCircleIcon
                className="mt-0.5 h-5 w-5 shrink-0 text-success"
                aria-hidden="true"
              />
              <p className="text-sm leading-6 text-foreground">
                The wallets from this result are now a reusable segment, ready
                for campaigns and automations.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-card p-3">
                <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  Profiles
                </div>
                <div className="mt-1 text-lg font-semibold text-foreground">
                  {typeof result.profileCount === "number"
                    ? result.profileCount.toLocaleString()
                    : "-"}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-card p-3">
                <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  New contacts
                </div>
                <div className="mt-1 text-lg font-semibold text-foreground">
                  {typeof result.contactsCreated === "number"
                    ? result.contactsCreated.toLocaleString()
                    : "-"}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onClose();
                  // Segments list lives on the audience surface.
                  router.push("/audience");
                }}
              >
                Audience segments
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const { segmentId } = result;
                  onClose();
                  setActiveTab("segments");
                  // Client-side navigation keeps the persistent dashboard
                  // layout and the just-invalidated segments cache.
                  router.push(`/intelligence/segments/detail/${segmentId}`);
                }}
              >
                View segment
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
