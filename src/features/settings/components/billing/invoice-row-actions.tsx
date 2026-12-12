import { ArrowUpRight03Icon, Download04Icon } from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import type { InvoiceRowAction } from "@/settings/utils/invoice-row-action";

const ArrowDownTrayIcon = hugeicon(Download04Icon, "ArrowDownTrayIcon");
const ArrowTopRightOnSquareIcon = hugeicon(
  ArrowUpRight03Icon,
  "ArrowTopRightOnSquareIcon"
);

export interface InvoiceRowActionsProps {
  action: InvoiceRowAction;
  invoiceId: string;
  isDownloading: boolean;
  onDownload: (invoiceId: string) => void;
}

interface HostedLinkProps {
  href: string;
  label: string;
  primary?: boolean;
  icon: "open" | "download";
}

function HostedLink({ href, label, primary, icon }: HostedLinkProps) {
  const Glyph = icon === "open" ? ArrowTopRightOnSquareIcon : ArrowDownTrayIcon;
  return (
    <Button asChild variant={primary ? "default" : "outline"} size="sm">
      <a href={href} target="_blank" rel="noopener noreferrer">
        {label}
        <Glyph aria-hidden="true" className="ml-1.5 size-3.5" />
      </a>
    </Button>
  );
}

/** What the last cell of an invoice row offers: pay, view, PDF or receipt. */
export const InvoiceRowActions = memo(function InvoiceRowActions({
  action,
  invoiceId,
  isDownloading,
  onDownload,
}: InvoiceRowActionsProps) {
  if (action.kind === "pay") {
    return <HostedLink primary href={action.href} label="Pay" icon="open" />;
  }
  if (action.kind === "stripe") {
    return (
      <div className="flex justify-end gap-2">
        {action.viewUrl ? (
          <HostedLink href={action.viewUrl} label="View" icon="open" />
        ) : null}
        {action.pdfUrl ? (
          <HostedLink href={action.pdfUrl} label="PDF" icon="download" />
        ) : null}
      </div>
    );
  }
  if (action.kind === "receipt") {
    return (
      <Button
        variant="outline"
        size="sm"
        disabled={isDownloading}
        onClick={() => onDownload(invoiceId)}
      >
        {isDownloading ? "Preparing…" : "Receipt"}
        <ArrowDownTrayIcon aria-hidden="true" className="ml-1.5 size-3.5" />
      </Button>
    );
  }
  return null;
});
