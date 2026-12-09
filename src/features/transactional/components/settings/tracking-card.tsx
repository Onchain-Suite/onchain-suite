"use client";

import { Switch } from "@/components/ui/switch";

import { RetentionCard } from "./retention-card";
import {
  useEmailSettings,
  useUpdateEmailSettings,
} from "@/transactional/hooks/use-email-settings";

const CARD = "rounded-xl border border-line-subtle bg-card p-4 sm:p-5";

interface ToggleProps {
  id: string;
  title: string;
  body: string;
  checked: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}

function Toggle({ id, title, body, checked, disabled, onChange }: ToggleProps) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line-subtle py-3 first:pt-0">
      <label htmlFor={id} className="min-w-0 text-[13px]">
        <span className="font-medium text-foreground">{title}</span>
        <span className="block text-[12.5px] leading-relaxed text-ink-tertiary">
          {body}
        </span>
      </label>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}

/**
 * Tracking and the log. The two switches are draft T5 and appear only once
 * the backend returns them; until then the card says what is true today.
 */
export function TrackingCard() {
  const settings = useEmailSettings();
  const update = useUpdateEmailSettings();
  const { data } = settings;
  const hasTracking = data?.track_opens_clicks !== undefined;
  const hasSandbox = data?.sandbox !== undefined;

  return (
    <section className={CARD} aria-labelledby="tx-tracking-title">
      <h2
        id="tx-tracking-title"
        className="mb-3 text-sm font-semibold text-foreground"
      >
        Tracking and the log
      </h2>
      {hasTracking ? (
        <Toggle
          id="tx-track"
          title="Track opens and clicks"
          body="Off by default. Transactional mail is judged on delivery, and rewritten links can look suspicious to filters."
          checked={Boolean(data?.track_opens_clicks)}
          disabled={update.isPending}
          onChange={(v) => update.mutate({ track_opens_clicks: v })}
        />
      ) : (
        <p className="border-b border-line-subtle pb-3 text-[12.5px] leading-relaxed text-ink-tertiary">
          Opens and clicks are not tracked: links go out as written. The log
          records delivery, bounces and complaints.
        </p>
      )}
      {hasSandbox ? (
        <Toggle
          id="tx-sandbox"
          title="Sandbox live keys"
          body="Live keys run every check and are logged, and nothing is delivered. For a staging app that holds a live key."
          checked={Boolean(data?.sandbox)}
          disabled={update.isPending}
          onChange={(v) => update.mutate({ sandbox: v })}
        />
      ) : null}
      <div className="pt-3">
        <RetentionCard />
      </div>
    </section>
  );
}
