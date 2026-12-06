"use client";

import { memo, useState } from "react";

import { ComposeEmailDialog } from "@/audience/components/compose-email-dialog";
import { EnvelopeIcon } from "@/audience/components/profile-detail/profile-detail-icons";
import { ProfileStatusBadge } from "@/audience/components/profile-detail/profile-status-badge";
import { ProfileWalletLine } from "@/audience/components/profile-detail/profile-wallet-line";
import { NO_EMAIL_CHANNEL_HINT } from "@/audience/constants/profile-detail";
import { hashHue } from "@/audience/utils";

interface ProfileDetailHeaderProps {
  isLoading: boolean;
  /** Seeds the avatar hue: the profile id, else the route id. */
  avatarSeed: string;
  recipientId: string;
  name: string;
  status: string;
  email: string;
  chain: string | null;
  hasEmailChannel: boolean;
  wallet: string;
  walletFull: string;
}

export const ProfileDetailHeader = memo(function ProfileDetailHeader({
  isLoading,
  avatarSeed,
  recipientId,
  name,
  status,
  email,
  chain,
  hasEmailChannel,
  wallet,
  walletFull,
}: ProfileDetailHeaderProps) {
  const [composeOpen, setComposeOpen] = useState(false);

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          {isLoading ? (
            <div className="h-14 w-14 rounded-full skeleton-wave" />
          ) : (
            <div
              className="flex h-14 w-14 items-center justify-center rounded-full text-xl font-semibold text-primary-foreground shadow-lg"
              style={{
                backgroundColor: `hsl(${hashHue(avatarSeed)}, 70%, 50%)`,
              }}
            >
              {name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              {isLoading ? (
                <div className="h-7 w-56 rounded skeleton-wave" />
              ) : (
                <>
                  <h1 className="break-all text-2xl font-light tracking-tight text-foreground">
                    {name}
                  </h1>
                  {status.length > 0 && <ProfileStatusBadge status={status} />}
                </>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              {isLoading ? (
                <>
                  <div className="h-4 w-40 rounded skeleton-wave" />
                  <div className="h-4 w-4 rounded skeleton-wave" />
                  <div className="h-4 w-32 rounded skeleton-wave" />
                </>
              ) : (
                <ProfileWalletLine
                  email={email}
                  chain={chain}
                  hasEmailChannel={hasEmailChannel}
                  wallet={wallet}
                  walletFull={walletFull}
                />
              )}
            </div>
          </div>
        </div>
        {hasEmailChannel ? (
          <button
            type="button"
            onClick={() => setComposeOpen(true)}
            className="flex shrink-0 items-center gap-2 self-start rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <EnvelopeIcon className="h-4 w-4" aria-hidden="true" />
            Send Email
          </button>
        ) : (
          <button
            disabled
            title={NO_EMAIL_CHANNEL_HINT}
            className="flex shrink-0 cursor-not-allowed items-center gap-2 self-start rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground opacity-50"
          >
            <EnvelopeIcon className="h-4 w-4" aria-hidden="true" />
            Send Email
          </button>
        )}
      </div>

      <ComposeEmailDialog
        open={composeOpen}
        onOpenChange={setComposeOpen}
        recipients={hasEmailChannel ? [{ id: recipientId, name, email }] : []}
      />
    </>
  );
});
