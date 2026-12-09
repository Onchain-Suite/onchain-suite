"use client";

import { SentIcon } from "@hugeicons/core-free-icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { Icon } from "@/components/common";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";

import { cn } from "@/lib/utils";

import { CHANNEL_META } from "../data/channels";
import { useChannelReadiness } from "../hooks/use-channel-readiness";
import type { ChannelId } from "../types/channel";
import { groupChannels } from "../utils/channel-groups";
import { outstandingChannels } from "../utils/handoff";
import { ChannelCard } from "./channel-card";
import { ChannelDetail } from "./channel-detail";
import { ChannelGridSkeleton } from "./channel-grid-skeleton";
import { HandoffDialog } from "./setup/handoff-dialog";

const isChannelId = (value: string | null): value is ChannelId =>
  value !== null && value in CHANNEL_META;

/**
 * Integrations -> Channels: where messages go out. The state of every channel
 * first, a card each in a grid grouped by how the channel reaches people, with
 * what is blocking it in plain words; open a card for its setup. The open
 * channel is in the address (`?channel=email`), so a link from the setup
 * checklist, a campaign or a handed-over task lands on it, and Back returns to
 * the list.
 */
export function ChannelsTab() {
  const { readiness, inputs, isLoading } = useChannelReadiness();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const param = searchParams?.get("channel") ?? null;
  const open = isChannelId(param) ? param : null;
  const [handing, setHanding] = useState(false);

  const query = searchParams?.toString() ?? "";
  const setOpen = useCallback(
    (id: ChannelId | null) => {
      const next = new URLSearchParams(query);
      next.set("tab", "channels");
      if (id) next.set("channel", id);
      else next.delete("channel");
      router.replace(`${pathname ?? "/integrations"}?${next.toString()}`, {
        scroll: false,
      });
    },
    [router, pathname, query]
  );

  const outstanding = useMemo(
    () => outstandingChannels(readiness),
    [readiness]
  );
  const groups = useMemo(() => groupChannels(readiness), [readiness]);

  const current = readiness.find((c) => c.id === open);
  if (current) {
    return (
      <ChannelDetail
        channel={current}
        inputs={inputs}
        onBack={() => setOpen(null)}
      />
    );
  }

  const live = readiness.filter((c) => c.status === "connected").length;
  const unknown = readiness.filter((c) => c.status === "unknown").length;

  return (
    <Frame spacing="default">
      <FrameHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <FrameTitle>
            <h2>Channels</h2>
          </FrameTitle>
          <FrameDescription className="max-w-xl text-xs">
            {isLoading
              ? "Checking which channels can send…"
              : `${String(live)} of ${String(readiness.length)} can send${
                  unknown > 0 ? `, ${String(unknown)} couldn't be checked` : ""
                }.`}{" "}
            Each needs one setup. Open a channel to do it, or send the steps to
            whoever holds the keys.
          </FrameDescription>
        </div>
        {!isLoading && outstanding.length > 0 ? (
          <Button variant="outline" size="sm" onClick={() => setHanding(true)}>
            <Icon icon={SentIcon} />
            Send setup to someone
          </Button>
        ) : null}
      </FrameHeader>

      {isLoading ? (
        <ChannelGridSkeleton />
      ) : (
        // Two-channel groups pair up side by side on wide screens and a longer
        // group takes the full row, so the grid keeps four even columns.
        <div className="grid gap-4 xl:grid-cols-2">
          {groups.map((g) => (
            <section
              key={g.id}
              aria-labelledby={`channels-${g.id}`}
              className={cn(
                "flex min-w-0 flex-col gap-1.5",
                g.channels.length > 2 && "xl:col-span-2"
              )}
            >
              <h3
                id={`channels-${g.id}`}
                className="px-(--frame-panel-header-px) text-xs font-medium text-muted-foreground"
              >
                {g.label}
              </h3>
              <div
                className={cn(
                  "grid gap-2 sm:grid-cols-2",
                  g.channels.length > 2 && "xl:grid-cols-4"
                )}
              >
                {g.channels.map((c) => (
                  <ChannelCard key={c.id} channel={c} onOpen={setOpen} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {handing ? (
        <HandoffDialog open onOpenChange={setHanding} channels={outstanding} />
      ) : null}
    </Frame>
  );
}
