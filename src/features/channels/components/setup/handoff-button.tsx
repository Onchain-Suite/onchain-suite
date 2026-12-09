"use client";

import { SentIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";

import { Icon } from "@/components/common";
import { Button } from "@/components/ui/button";

import { HandoffDialog } from "./handoff-dialog";
import { SETUP_GUIDES } from "@/channels/data/setup-guides";
import type { ChannelId } from "@/channels/types/channel";

/**
 * Handoff at the blocker, not on a page of its own: every channel that is not
 * live yet carries this in its header, so a dead end has a way out.
 */
export function HandoffButton({ channel }: { channel: ChannelId }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        title={`Not your job? Send this to ${SETUP_GUIDES[channel].who}`}
      >
        <Icon icon={SentIcon} />
        Send to someone
      </Button>
      {open ? (
        <HandoffDialog
          open
          onOpenChange={setOpen}
          channels={[channel]}
          preselect={[channel]}
        />
      ) : null}
    </>
  );
}
