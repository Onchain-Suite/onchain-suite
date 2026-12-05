"use client";

import { Download04Icon } from "@hugeicons/core-free-icons";

import { hugeicon } from "@/components/common";

import { UI } from "@/features/website/onchain-suite/data/retention-playbook";
import { trackPlaybookEvent } from "@/features/website/onchain-suite/utils/playbook-analytics";

const ArrowDownTrayIcon = hugeicon(Download04Icon, "ArrowDownTrayIcon");

/**
 * The button under a strategy's title: download this page as a PDF. The file
 * is static, exported by scripts/export-playbook-pdfs.sh, so this is a plain
 * link with the download attribute, counted when pressed.
 */
export function PdfButton({
  href,
  strategy,
}: {
  href: string;
  /** The chapter id, for the download count. */
  strategy: string;
}) {
  return (
    <a
      href={href}
      download
      className="btn lg rp-pdf-btn"
      onClick={() =>
        trackPlaybookEvent({
          name: "retention_playbook_pdf_download",
          strategy,
        })
      }
    >
      <ArrowDownTrayIcon className="rp-icon-sm" aria-hidden="true" />
      {UI.downloadPdf}
    </a>
  );
}
