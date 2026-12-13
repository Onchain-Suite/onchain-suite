"use client";

import {
  FingerPrintIcon as FingerPrintGlyph,
  RefreshIcon,
} from "@hugeicons/core-free-icons";
import { useState } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const FingerPrintIcon = hugeicon(FingerPrintGlyph, "FingerPrintIcon");

interface PasskeyAddFormProps {
  pending: boolean;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}

/** Mounted only while adding, so the name draft resets when it closes. */
const PasskeyAddForm = ({
  pending,
  onSubmit,
  onCancel,
}: PasskeyAddFormProps) => {
  const [name, setName] = useState("");

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background/60 p-4 sm:flex-row sm:items-center">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSubmit(name);
          if (e.key === "Escape" && !pending) onCancel();
        }}
        placeholder="Passkey name (e.g. MacBook Touch ID)"
        className="h-10 bg-background"
        autoFocus
        aria-label="New passkey name"
      />
      <div className="flex shrink-0 justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button
          size="sm"
          className="gap-2"
          onClick={() => onSubmit(name)}
          disabled={pending}
        >
          {pending ? (
            <ArrowPathIcon
              className="h-4 w-4 animate-spin"
              aria-hidden="true"
            />
          ) : (
            <FingerPrintIcon className="h-4 w-4" aria-hidden="true" />
          )}
          {pending ? "Waiting for device..." : "Create"}
        </Button>
      </div>
    </div>
  );
};

export default PasskeyAddForm;
