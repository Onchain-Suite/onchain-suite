"use client";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import { cn } from "@/lib/utils";

import type { IndexerProvider } from "@/integrations/contracts";
import {
  INDEXER_PROVIDER_COPY,
  INDEXER_PROVIDERS,
} from "@/integrations/utils/indexer-streams";

export interface IndexerProviderPickerProps {
  value: IndexerProvider;
  onChange: (provider: IndexerProvider) => void;
  /** Providers that already have a URL. */
  ready: ReadonlySet<IndexerProvider>;
}

const isProvider = (v: string): v is IndexerProvider =>
  (INDEXER_PROVIDERS as readonly string[]).includes(v);

/** Which stream provider the URL is for. */
export function IndexerProviderPicker({
  value,
  onChange,
  ready,
}: IndexerProviderPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label>Provider</Label>
      <RadioGroup
        value={value}
        onValueChange={(v) => {
          if (isProvider(v)) onChange(v);
        }}
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {INDEXER_PROVIDERS.map((p) => (
          <label
            key={p}
            htmlFor={`indexer-provider-${p}`}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-sm transition-colors",
              value === p
                ? "border-primary bg-primary/5"
                : "border-border hover:bg-muted/50"
            )}
          >
            <RadioGroupItem id={`indexer-provider-${p}`} value={p} />
            <span className="min-w-0">
              <span className="block font-medium text-foreground">
                {INDEXER_PROVIDER_COPY[p].label}
              </span>
              {ready.has(p) ? (
                <span className="block text-xs text-muted-foreground">
                  URL ready
                </span>
              ) : null}
            </span>
          </label>
        ))}
      </RadioGroup>
    </div>
  );
}
