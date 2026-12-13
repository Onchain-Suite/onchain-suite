import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface HoldoutPctFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  /** The percentage the "Use N% suggested" button fills in. */
  suggested: number;
  /** Offer the suggestion (editable, and the field reads 0). */
  offerSuggestion: boolean;
  /** Disables the suggestion while a request is in flight. */
  busy: boolean;
  "aria-describedby"?: string;
  "aria-label"?: string;
}

export function HoldoutPctField({
  id,
  value,
  onChange,
  disabled,
  suggested,
  offerSuggestion,
  busy,
  "aria-describedby": describedBy,
  "aria-label": ariaLabel,
}: HoldoutPctFieldProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={100}
        step={1}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-24 rounded-lg"
        aria-describedby={describedBy}
        aria-label={ariaLabel}
      />
      <span className="text-sm text-muted-foreground">%</span>
      {offerSuggestion ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="rounded-lg"
          disabled={busy}
          onClick={() => onChange(String(suggested))}
        >
          Use {suggested}% suggested
        </Button>
      ) : null}
    </div>
  );
}
