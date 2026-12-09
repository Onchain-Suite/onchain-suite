"use client";

import { SentIcon } from "@hugeicons/core-free-icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { Icon } from "@/components/common";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { CHANNEL_META } from "../data/channels";
import { useChannelReadiness } from "../hooks/use-channel-readiness";
import type { ChannelId } from "../types/channel";
import { outstandingChannels } from "../utils/handoff";
import { ChannelDetail } from "./channel-detail";
import { ChannelRow } from "./channel-row";
import { HandoffDialog } from "./setup/handoff-dialog";

const isChannelId = (value: string | null): value is ChannelId =>
  value !== null && value in CHANNEL_META;

/**
 * Integrations -> Channels: where messages go out. The state of every channel
 * first, one row each, with what is blocking it in plain words; open a row for
 * its setup. The open channel is in the address (`?channel=email`), so a link
 * from the setup checklist, a campaign or a handed-over task lands on it, and
 * Back returns to the list.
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

      {/* A list of full-width rows, so the panel's own inset goes. */}
      <FramePanel className="p-0">
        {isLoading ? (
          <ul aria-busy="true" className="divide-y divide-border">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3">
                <Skeleton className="size-9 rounded-lg" />
                <span className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-56 max-w-full" />
                </span>
                <Skeleton className="h-5 w-16 rounded-full" />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="divide-y divide-border">
            {readiness.map((c) => (
              <li key={c.id}>
                <ChannelRow channel={c} onOpen={setOpen} />
              </li>
            ))}
          </ul>
        )}
      </FramePanel>

      {handing ? (
        <HandoffDialog open onOpenChange={setHanding} channels={outstanding} />
      ) : null}
    </Frame>
  );
}
