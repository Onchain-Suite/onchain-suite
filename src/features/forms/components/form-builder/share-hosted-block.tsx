import {
  Download04Icon,
  QrCodeIcon,
  Upload04Icon,
} from "@hugeicons/core-free-icons";
import QRCode from "react-qr-code";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import type { useFormShare } from "@/forms/hooks/use-form-share";

interface ShareHostedBlockProps {
  publicUrl: string;
  share: ReturnType<typeof useFormShare>;
}

export function ShareHostedBlock({ publicUrl, share }: ShareHostedBlockProps) {
  const { qrOpen, setQrOpen, qrRef, copy, downloadQr } = share;
  return (
    <div className="mx-auto max-w-xl space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon icon={Upload04Icon} className="size-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">Hosted page</p>
          <p className="text-xs text-muted-foreground">
            Share this link anywhere - no site needed. We host and secure the
            page.
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <Input readOnly value={publicUrl} className="font-mono text-sm" />
        <Button variant="outline" onClick={copy}>
          Copy
        </Button>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" asChild>
          <a href={publicUrl} target="_blank" rel="noreferrer">
            <Icon icon={Upload04Icon} className="size-4" />
            Open
          </a>
        </Button>
        <Button variant="outline" size="sm" onClick={() => setQrOpen(true)}>
          <Icon icon={QrCodeIcon} className="size-4" />
          QR code
        </Button>
      </div>

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>Scan to open the form</DialogTitle>
          </DialogHeader>
          {/* A QR code needs a light quiet zone in both themes to scan. */}
          <div
            ref={qrRef}
            className="mx-auto rounded-xl bg-qr-canvas p-4"
            style={{ width: "fit-content" }}
          >
            <QRCode value={publicUrl || " "} size={200} />
          </div>
          <p className="truncate text-center text-xs text-muted-foreground">
            {publicUrl}
          </p>
          <Button variant="outline" size="sm" onClick={downloadQr}>
            <Icon icon={Download04Icon} className="size-4" />
            Download SVG
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
