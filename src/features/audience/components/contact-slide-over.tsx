"use client";

import {
  FingerPrintIcon as FingerPrintGlyph,
  Mail01Icon,
  PlusSignIcon,
  SentIcon,
  SmartPhone01Icon,
} from "@hugeicons/core-free-icons";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { hugeicon } from "@/components/common";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import {
  type AudienceProfile,
  type AudienceSegment,
  audienceService,
} from "../audience.service";
import {
  deriveDisplayName,
  extractSocialHandles,
  extractWalletFields,
  formatAsOf,
  formatUsd,
  getChainMeta,
  isAddressLike,
  isSyntheticWalletEmail,
  normalizeTags,
  portfolioUsd,
  readChannels,
  readOnchainFreshness,
} from "../utils";
import { readFieldValues } from "../utils/contact-fields";
import { stageForProfile } from "../utils/lifecycle";
import { ApplyTagsPopover } from "./apply-tags-popover";
import { ContactConsentPanel } from "./consent/contact-consent-panel";
import { ContactActivityPanel } from "./contact-activity-panel";
import { ContactChannel, SOCIAL_CHANNELS } from "./contact-channel";
import { ContactHealthPanel } from "./contact-health-panel";
import { ContactFieldsPanel } from "./fields/contact-fields-panel";
import {
  AppIconCluster,
  ChainIconCluster,
  TokenIconCluster,
} from "./icon-cluster";
import { StageBadge } from "./stage-badge";

const DevicePhoneMobileIcon = hugeicon(
  SmartPhone01Icon,
  "DevicePhoneMobileIcon"
);
const EnvelopeIcon = hugeicon(Mail01Icon, "EnvelopeIcon");
const FingerPrintIcon = hugeicon(FingerPrintGlyph, "FingerPrintIcon");
const PaperAirplaneIcon = hugeicon(SentIcon, "PaperAirplaneIcon");
const PlusIcon = hugeicon(PlusSignIcon, "PlusIcon");

export interface ContactSlideOverProps {
  profile: AudienceProfile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableTags: string[];
  applyingTags: boolean;
  onApplyTags: (profileId: string, tags: string[]) => Promise<void> | void;
  onCompose: (profile: AudienceProfile) => void;
  segments: AudienceSegment[];
  addingToSegment: boolean;
  onAddToSegment: (
    segmentId: string,
    profileId: string
  ) => Promise<void> | void;
}

export function ContactSlideOver({
  profile,
  open,
  onOpenChange,
  availableTags,
  applyingTags,
  onApplyTags,
  onCompose,
  segments,
  addingToSegment,
  onAddToSegment,
}: ContactSlideOverProps) {
  const derived = useMemo(() => {
    if (!profile) return null;
    const { walletFull, wallet } = extractWalletFields(profile);
    const socials = extractSocialHandles(profile.attributes ?? profile);
    const rawEmail =
      typeof profile.email === "string" ? profile.email : undefined;
    const email =
      rawEmail && !isSyntheticWalletEmail(rawEmail) ? rawEmail : undefined;
    const nameField =
      typeof profile.name === "string" ? profile.name.trim() : "";
    const named =
      nameField && !isAddressLike(nameField)
        ? nameField
        : (socials.ens ?? undefined);
    const verified = profile.status === "verified";
    const primaryWallet = Array.isArray(profile.wallets)
      ? (profile.wallets.find((w) => w?.isPrimary) ?? profile.wallets[0])
      : undefined;
    const chain = getChainMeta(primaryWallet?.chain);
    // Prefer the server's real per-channel reachability; fall back to a
    // heuristic only when the API didn't return a `channels` object.
    const channels = readChannels(profile);
    // Identity source from data, not a hardcoded literal. Fall back to an
    // honest inference from what we do know rather than claiming "ZK-verified".
    const rawSource =
      typeof profile.identitySource === "string"
        ? profile.identitySource.trim()
        : "";
    const identitySource =
      rawSource ||
      (verified
        ? "ZK-verified link"
        : walletFull
          ? "Wallet sign-in"
          : "Imported or form signup");
    return {
      title: named ?? (walletFull ? wallet : deriveDisplayName(profile)),
      walletFull,
      walletShort: wallet,
      email,
      verified,
      stage: stageForProfile(profile),
      tags: normalizeTags(profile.tags),
      homeChain: chain?.name ?? primaryWallet?.chain ?? "-",
      portfolioUsd: portfolioUsd(profile),
      freshness: readOnchainFreshness(profile),
      channels,
      socials,
      identitySource,
      emailLinked: channels
        ? Boolean(channels.email)
        : Boolean(email) || verified,
      hasPush: channels ? Boolean(channels.inapp) : Boolean(walletFull),
    };
  }, [profile]);

  // Holdings for the one wallet. Keyed per wallet so it is cached independently;
  // only fetched while the sheet is open and the contact has a wallet. The entry
  // is keyed by the lowercased address (wallets with no activity are absent).
  const walletFull = derived?.walletFull ?? "";
  const walletKey = walletFull.toLowerCase();
  const holdingsQuery = useQuery({
    queryKey: ["audience", "wallet-onchain-summary", "one", walletKey],
    queryFn: () => audienceService.getWalletOnchainSummary([walletFull]),
    enabled: open && walletKey.length > 0,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60_000,
  });
  const holdings = walletKey ? holdingsQuery.data?.[walletKey] : undefined;
  const hasHoldings = Boolean(
    holdings &&
    (holdings.chains.length > 0 ||
      holdings.protocols.length > 0 ||
      holdings.tokens.length > 0)
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto p-0 sm:max-w-md"
      >
        {profile && derived ? (
          <>
            <SheetHeader className="border-b border-border p-6">
              <SheetTitle className="flex items-center gap-2 text-lg">
                <FingerPrintIcon
                  className="size-5 text-primary"
                  aria-hidden="true"
                />
                {derived.title}
              </SheetTitle>
              {derived.walletFull ? (
                <p className="font-mono text-sm text-muted-foreground">
                  {derived.walletShort}
                </p>
              ) : null}
              <div className="pt-1">
                <StageBadge stage={derived.stage} />
              </div>
            </SheetHeader>

            <div className="space-y-6 p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-4">
                  {/* What the wallet holds, not estimated lifetime value:
                      the profile's est. LTV is a different figure. */}
                  <p className="text-xs text-muted-foreground">
                    Portfolio value
                  </p>
                  <p className="mt-1 text-xl font-semibold text-foreground">
                    {typeof derived.portfolioUsd === "number" ? (
                      formatUsd(derived.portfolioUsd)
                    ) : (
                      <>
                        -<span className="sr-only">No data</span>
                      </>
                    )}
                  </p>
                  {typeof derived.portfolioUsd === "number" &&
                  (derived.freshness.asOf || derived.freshness.partial) ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {[
                        formatAsOf(derived.freshness.asOf),
                        derived.freshness.partial
                          ? "partial: some chains have data older than 90 days"
                          : null,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  ) : null}
                </div>
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">Home chain</p>
                  <p className="mt-1 text-xl font-semibold text-foreground">
                    {derived.homeChain}
                  </p>
                </div>
              </div>

              <ContactFieldsPanel
                key={profile.id}
                profileId={profile.id}
                initialValues={readFieldValues(profile.fields)}
              />

              <ContactHealthPanel profileId={profile.id} open={open} />

              <ContactConsentPanel profileId={profile.id} open={open} />

              <ContactActivityPanel profileId={profile.id} open={open} />

              {derived.walletFull ? (
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Holdings
                  </p>
                  {holdingsQuery.isLoading ? (
                    <p className="text-sm text-muted-foreground">
                      Loading holdings…
                    </p>
                  ) : hasHoldings && holdings ? (
                    <div className="space-y-2.5">
                      {holdings.chains.length > 0 ? (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm text-muted-foreground">
                            Chains
                          </span>
                          <ChainIconCluster chains={holdings.chains} max={6} />
                        </div>
                      ) : null}
                      {holdings.protocols.length > 0 ? (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm text-muted-foreground">
                            Apps
                          </span>
                          <AppIconCluster
                            protocols={holdings.protocols}
                            chips={holdings.protocolChips}
                            max={6}
                          />
                        </div>
                      ) : null}
                      {holdings.tokens.length > 0 ? (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm text-muted-foreground">
                            Tokens
                          </span>
                          <TokenIconCluster tokens={holdings.tokens} max={6} />
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No on-chain activity synced yet.
                    </p>
                  )}
                </div>
              ) : null}

              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Linked channels
                </p>
                <div className="space-y-2">
                  <ContactChannel
                    icon={
                      <EnvelopeIcon className="size-4" aria-hidden="true" />
                    }
                    label="Email"
                    status={derived.email ?? "ZK-protected · identity hidden"}
                    linked={derived.emailLinked}
                  />
                  <ContactChannel
                    icon={
                      <DevicePhoneMobileIcon
                        className="size-4"
                        aria-hidden="true"
                      />
                    }
                    label="In-app push"
                    status={derived.hasPush ? "device signed in" : "no device"}
                    linked={derived.hasPush}
                  />
                  {SOCIAL_CHANNELS.map((c) => {
                    const linked = Boolean(derived.channels?.[c.channelKey]);
                    if (!linked) return null;
                    const handle = c.handleKey
                      ? derived.socials[c.handleKey]
                      : undefined;
                    return (
                      <ContactChannel
                        key={c.channelKey}
                        icon={c.icon}
                        label={c.label}
                        status={handle ?? "connected"}
                        linked
                      />
                    );
                  })}
                </div>
              </div>

              {derived.walletFull ? (
                <p className="text-xs leading-5 text-muted-foreground">
                  Identity source: {derived.identitySource}. The wallet is the
                  record; channels attach to it and resolve lazily.
                </p>
              ) : null}

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Tags
                  </p>
                  <ApplyTagsPopover
                    availableTags={availableTags}
                    isApplying={applyingTags}
                    onApply={(tags) => onApplyTags(profile.id, tags)}
                    trigger={
                      <button
                        type="button"
                        className="text-xs font-medium text-link hover:underline"
                      >
                        Add tag
                      </button>
                    }
                  />
                </div>
                {derived.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {derived.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-sm text-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No tags yet.</p>
                )}
              </div>
            </div>

            <div className="mt-auto flex items-center justify-end gap-2 border-t border-border p-4">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="rounded-xl"
                    disabled={segments.length === 0 || addingToSegment}
                  >
                    <PlusIcon className="mr-1.5 size-4" aria-hidden="true" />
                    Add to segment
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="max-h-64 w-56 overflow-y-auto p-1"
                >
                  {segments.length === 0 ? (
                    <p className="px-2 py-1.5 text-sm text-muted-foreground">
                      No lists yet.
                    </p>
                  ) : (
                    segments.map((seg) => (
                      <button
                        key={seg.id}
                        type="button"
                        disabled={addingToSegment}
                        onClick={() => onAddToSegment(seg.id, profile.id)}
                        className="flex w-full items-center rounded-md px-2 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-50"
                      >
                        {seg.name}
                      </button>
                    ))
                  )}
                </PopoverContent>
              </Popover>
              <Button
                className="rounded-xl"
                // Gate on reachability, not a plaintext address: a ZK-protected
                // contact is email-reachable with the address hidden, and a
                // push-reachable contact has no email at all. Both were wrongly
                // blocked by `!derived.email`.
                disabled={!derived.emailLinked && !derived.hasPush}
                onClick={() => onCompose(profile)}
              >
                <PaperAirplaneIcon
                  className="mr-1.5 size-4"
                  aria-hidden="true"
                />
                Send a test
              </Button>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
