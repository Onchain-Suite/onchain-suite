import { memo } from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { InformationCircleIcon } from "@/audience/components/import-export/icons";
import { EXPECTED_FIELDS } from "@/audience/constants/import-export";

/** Small info popover documenting the accepted CSV / JSON shape. */
export const FormatHelp = memo(function FormatHelp() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Expected file format"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <InformationCircleIcon className="h-5 w-5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(340px,calc(100vw-2rem))] rounded-xl p-0 text-sm"
      >
        <div className="border-b border-border px-4 py-3">
          <p className="font-medium text-foreground">Expected file format</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            CSV needs a header row. JSON should be an array of objects (or{" "}
            <code className="rounded bg-muted px-1">{"{ data: [...] }"}</code>).
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Recognized columns / keys
          </p>
          <div className="space-y-1.5">
            {EXPECTED_FIELDS.map((f) => (
              <div
                key={f.key}
                className="flex items-center justify-between gap-3"
              >
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {f.key}
                </code>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {f.note}
                  {f.required ? (
                    <span className="rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-link">
                      required
                    </span>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-border bg-muted/40 p-2.5">
            <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              CSV example
            </p>
            <pre className="overflow-x-auto font-mono text-[11px] text-foreground">
              {`email,name,wallet,tags
a@x.io,Ada,0xAbC…,vip`}
            </pre>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
});
