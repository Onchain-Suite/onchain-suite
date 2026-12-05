"use client";

import { SentIcon } from "@hugeicons/core-free-icons";
import { memo } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { hugeicon } from "@/components/common";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { DiscordPostTarget } from "@/campaigns/discord/discord-post-target";
import { DeliveryChoice } from "@/campaigns/dm-send/delivery-choice";
import type { CampaignFormData } from "@/campaigns/validations";

const PaperAirplaneIcon = hugeicon(SentIcon, "PaperAirplaneIcon");

/**
 * Discord content step. Either one message posted to a server channel through
 * the org's bot (`channelsContent.discord.{text,channelId}`), or the same text
 * as a DM to each member who opted in. Discord only allows bot DMs that follow
 * the person's own action, so a DM send goes through the consent dialog.
 */
export const DiscordMessageStep = memo(function DiscordMessageStep({
  form,
}: {
  form: UseFormReturn<CampaignFormData>;
}) {
  const text = useWatch({ control: form.control, name: "discordText" }) ?? "";
  const delivery =
    useWatch({ control: form.control, name: "discordDelivery" }) ?? "post";

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
        <PaperAirplaneIcon
          aria-hidden="true"
          className="mt-0.5 h-5 w-5 shrink-0 text-primary"
        />
        <div className="text-sm text-muted-foreground">
          Sent through your connected bot. Connect a bot in{" "}
          <span className="font-medium text-foreground">
            Settings → Integrations
          </span>{" "}
          first, and invite it to your server.
        </div>
      </div>

      <DeliveryChoice
        id="discord-delivery"
        value={delivery}
        onChange={(v) =>
          form.setValue("discordDelivery", v, { shouldDirty: true })
        }
        options={[
          {
            value: "post",
            label: "Post to a channel",
            hint: "One message in your server.",
          },
          {
            value: "dm",
            label: "DM members",
            hint: "A DM to each member who opted in through your link. Up to 2,000 a day.",
          },
        ]}
      />

      {delivery === "post" ? <DiscordPostTarget form={form} /> : null}

      <div className="space-y-1.5">
        <Label htmlFor="discord-text">Message</Label>
        <Textarea
          id="discord-text"
          rows={6}
          placeholder="Write your Discord message…"
          value={text}
          onChange={(e) =>
            form.setValue("discordText", e.target.value, {
              shouldDirty: true,
            })
          }
        />
        <p className="text-xs text-muted-foreground">
          {text.trim().length === 0
            ? "Plain text. Discord markdown is supported."
            : `${text.length} character${text.length === 1 ? "" : "s"}`}
        </p>
      </div>
    </div>
  );
});
