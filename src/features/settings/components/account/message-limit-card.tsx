"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { SettingsCard } from "@/features/settings/components/settings-card";
import { messagingSettingsService } from "@/features/settings/messaging-settings.service";
import {
  describeFrequencyCap,
  MAX_PER_CONTACT,
  parseLimitInput,
  WINDOW_DAYS,
} from "@/features/settings/utils/frequency-cap";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Switch } from "@/shared/components/ui/switch";
import { useMyOrgRole } from "@/shared/hooks/client/use-my-org-role";

const FREQUENCY_CAP_QUERY_KEY = ["organization", "settings", "frequency-cap"];

const numberCls = "h-9 w-20 text-center tabular-nums";

/**
 * The workspace message limit: at most N marketing messages per contact
 * every D days, across every journey. A journey message that would go over
 * it is skipped and the contact moves on. Owner/admin only to change.
 * Hidden on a backend that does not serve the setting yet.
 */
export function MessageLimitCard() {
  const queryClient = useQueryClient();
  const { role } = useMyOrgRole();
  const canEdit = role === "OWNER" || role === "ADMIN";

  const settingsQuery = useQuery({
    queryKey: FREQUENCY_CAP_QUERY_KEY,
    queryFn: () => messagingSettingsService.getFrequencyCap(),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const settings = settingsQuery.data;
  const [enabled, setEnabled] = useState(false);
  const [maxText, setMaxText] = useState(String(MAX_PER_CONTACT.fallback));
  const [daysText, setDaysText] = useState(String(WINDOW_DAYS.fallback));

  useEffect(() => {
    if (!settings) return;
    setEnabled(settings.enabled);
    setMaxText(String(settings.maxPerContact));
    setDaysText(String(settings.windowDays));
  }, [settings]);

  const maxPerContact = parseLimitInput(maxText, MAX_PER_CONTACT);
  const windowDays = parseLimitInput(daysText, WINDOW_DAYS);
  const isValid = maxPerContact !== null && windowDays !== null;
  const isDirty =
    !!settings &&
    (enabled !== settings.enabled ||
      maxPerContact !== settings.maxPerContact ||
      windowDays !== settings.windowDays);

  const saveMutation = useMutation({
    mutationFn: () =>
      messagingSettingsService.updateFrequencyCap({
        enabled,
        ...(maxPerContact !== null ? { maxPerContact } : {}),
        ...(windowDays !== null ? { windowDays } : {}),
      }),
    onSuccess: (next) => {
      queryClient.setQueryData(FREQUENCY_CAP_QUERY_KEY, next);
      toast.success("Message limit saved.");
    },
    onError: (err) =>
      toast.error(
        err instanceof Error ? err.message : "Couldn't save the message limit."
      ),
  });

  // An older backend without the setting: nothing to show.
  if (settingsQuery.isSuccess && settings === null) return null;

  const disabled = !canEdit || saveMutation.isPending;

  return (
    <SettingsCard
      title="Message limit per contact"
      description="Keep any one contact from getting too many marketing messages, across all your journeys."
      action={
        settings ? (
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
            {describeFrequencyCap(settings)}
          </span>
        ) : undefined
      }
    >
      {settingsQuery.isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-6 w-full max-w-sm rounded-lg" />
          <Skeleton className="h-10 w-48 rounded-lg" />
        </div>
      ) : settingsQuery.isError || !settings ? (
        <p className="text-sm text-amber-500">
          Couldn&apos;t load the message limit.{" "}
          <button
            type="button"
            onClick={() => settingsQuery.refetch()}
            className="font-medium text-primary hover:underline"
          >
            Retry
          </button>
        </p>
      ) : (
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <Label
                htmlFor="message-limit-enabled"
                className="cursor-pointer text-sm font-medium"
              >
                Limit messages per contact
              </Label>
              <p className="text-xs text-muted-foreground">
                When a journey message would go over the limit, that message is
                skipped and the contact moves on to the next step.
              </p>
            </div>
            <Switch
              id="message-limit-enabled"
              checked={enabled}
              disabled={disabled}
              onCheckedChange={setEnabled}
              className="data-[state=checked]:bg-primary"
            />
          </div>

          <div
            className={`flex flex-wrap items-center gap-2 border-t border-border/50 pt-5 text-sm text-foreground ${enabled ? "" : "opacity-60"}`}
          >
            <span>At most</span>
            <Input
              type="number"
              inputMode="numeric"
              min={MAX_PER_CONTACT.min}
              max={MAX_PER_CONTACT.max}
              aria-label="Messages per contact"
              aria-invalid={maxPerContact === null}
              value={maxText}
              disabled={disabled || !enabled}
              onChange={(e) => setMaxText(e.target.value)}
              className={numberCls}
            />
            <span>messages per contact every</span>
            <Input
              type="number"
              inputMode="numeric"
              min={WINDOW_DAYS.min}
              max={WINDOW_DAYS.max}
              aria-label="Days"
              aria-invalid={windowDays === null}
              value={daysText}
              disabled={disabled || !enabled}
              onChange={(e) => setDaysText(e.target.value)}
              className={numberCls}
            />
            <span>days</span>
          </div>
          {!isValid ? (
            <p className="text-xs text-destructive">
              Use {MAX_PER_CONTACT.min} to {MAX_PER_CONTACT.max} messages and{" "}
              {WINDOW_DAYS.min} to {WINDOW_DAYS.max} days.
            </p>
          ) : null}

          <p className="text-xs leading-relaxed text-muted-foreground">
            Transactional emails, like receipts and one-time codes, never count
            and are never held back. Campaign emails count toward the limit, but
            are always sent.
          </p>

          {canEdit ? (
            <div className="flex justify-end">
              <Button
                type="button"
                className="rounded-xl"
                disabled={!isDirty || !isValid || saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                {saveMutation.isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Only owners and admins can change the message limit.
            </p>
          )}
        </div>
      )}
    </SettingsCard>
  );
}

export default MessageLimitCard;
