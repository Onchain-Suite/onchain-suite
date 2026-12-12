"use client";

import type { ReactNode } from "react";

import { XMarkIcon } from "./panel-icons";

export interface PanelHeadProps {
  icon: ReactNode;
  eyebrow: string;
  title: string;
  entry?: boolean;
  onClose?: () => void;
}

/** A header naming the step, with a close button when the panel can close. */
export function PanelHead({
  icon,
  eyebrow,
  title,
  entry = false,
  onClose,
}: PanelHeadProps) {
  return (
    <header className="abp-head">
      <span className={`abp-ic${entry ? " abp-ic--entry" : ""}`}>{icon}</span>
      <div>
        <i>{eyebrow}</i>
        <b>{title}</b>
      </div>
      {onClose && (
        <button
          type="button"
          className="abp-close"
          aria-label="Close settings"
          onClick={onClose}
        >
          <XMarkIcon aria-hidden="true" className="h-4 w-4" />
        </button>
      )}
    </header>
  );
}
