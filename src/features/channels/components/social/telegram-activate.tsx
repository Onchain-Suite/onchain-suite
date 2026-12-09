"use client";

import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { telegramOptInSince } from "@/channels/utils/telegram";
import { connectionsQueries, useConnection } from "@/integrations";
import { explainTelegramError, telegramService } from "@/settings";

const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");

const DAY = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/**
 * Point the connected bot at our webhook so people who press Start on it are
 * recorded as opted in. Idempotent, so it is safe to run again after replacing
 * the token. Whether it is already on is read off the saved connection, so it
 * survives a reload.
 */
export function TelegramActivate() {
  const { organizationId, connection } = useConnection("telegram");
  const queryClient = useQueryClient();
  const activate = useMutation({
    mutationFn: () => telegramService.activate(),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: connectionsQueries.list(organizationId).queryKey,
      }),
  });
  const since = telegramOptInSince(connection);

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        Telegram can&apos;t message anyone first. Turn on opt-ins so a person
        who starts your bot can be reached from then on.
      </p>
      {activate.isSuccess || since ? (
        <p className="inline-flex items-center gap-1.5 text-sm text-success">
          <CheckCircleIcon aria-hidden="true" className="size-4" />
          {since
            ? `Opt-ins are on since ${DAY.format(since)}.`
            : "Opt-ins are on."}
        </p>
      ) : (
        <Button
          size="sm"
          onClick={() => activate.mutate()}
          disabled={activate.isPending}
        >
          {activate.isPending ? "Turning on…" : "Turn on opt-ins"}
        </Button>
      )}
      {activate.error ? (
        <p className="text-xs text-destructive">
          {explainTelegramError(activate.error.message) ??
            activate.error.message}
        </p>
      ) : null}
    </div>
  );
}
