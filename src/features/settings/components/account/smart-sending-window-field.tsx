import { type ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  SMART_SENDING_MAX_HOURS,
  SMART_SENDING_MIN_HOURS,
} from "@/settings/smart-sending.service";

interface SmartSendingWindowFieldProps {
  value: string;
  onChange: (next: string) => void;
  disabled: boolean;
  /** Show the "enter a whole number" error under the field. */
  invalid: boolean;
  /** Slot beside the input, for the "reset to default" button. */
  children?: ReactNode;
}

/** The suppression-window input with its help text and validation error. */
export function SmartSendingWindowField({
  value,
  onChange,
  disabled,
  invalid,
  children,
}: SmartSendingWindowFieldProps) {
  return (
    <section className="space-y-2">
      <Label htmlFor="smart-sending-window">Suppression window</Label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id="smart-sending-window"
          type="number"
          inputMode="numeric"
          min={SMART_SENDING_MIN_HOURS}
          max={SMART_SENDING_MAX_HOURS}
          step={1}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-28 rounded-lg"
          aria-describedby="smart-sending-window-help"
        />
        <span className="text-sm text-muted-foreground">hours</span>
        {children}
      </div>
      <p
        id="smart-sending-window-help"
        className="text-xs text-muted-foreground"
      >
        A campaign won&apos;t send to anyone who received a message from you
        within this window. Between {SMART_SENDING_MIN_HOURS} and{" "}
        {SMART_SENDING_MAX_HOURS} hours. A campaign can override this for
        itself.
      </p>
      {invalid ? (
        <p className="text-xs text-destructive">
          Enter a whole number between {SMART_SENDING_MIN_HOURS} and{" "}
          {SMART_SENDING_MAX_HOURS}.
        </p>
      ) : null}
    </section>
  );
}
