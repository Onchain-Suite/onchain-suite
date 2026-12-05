"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";

/** Copy-link and QR download/dialog behaviour for the Share tab. */
export function useFormShare(publicUrl: string) {
  const [qrOpen, setQrOpen] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  const copy = () => {
    navigator.clipboard
      .writeText(publicUrl)
      .then(() => toast.success("Link copied"))
      .catch(() => toast.error("Couldn't copy"));
  };

  const downloadQr = () => {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], {
      type: "image/svg+xml",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "form-qr.svg";
    a.click();
    URL.revokeObjectURL(url);
  };

  return { qrOpen, setQrOpen, qrRef, copy, downloadQr };
}
