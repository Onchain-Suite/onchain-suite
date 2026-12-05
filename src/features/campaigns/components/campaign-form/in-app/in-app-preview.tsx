import type { PushPlacement } from "@/campaigns/campaigns.service";
import { BrowserFrame } from "@/campaigns/components/campaign-form/in-app/browser-frame";
import { MobilePushCard } from "@/campaigns/components/campaign-form/in-app/mobile-push-card";
import { NotificationCard } from "@/campaigns/components/campaign-form/in-app/notification-card";
import { IN_APP_DEFAULTS } from "@/campaigns/constants/in-app-message";

export interface InAppPreviewProps {
  placement: PushPlacement;
  title: string;
  body: string;
  ctaLabel: string;
  accent: string;
  dismissible?: boolean;
  /** The org's verified domain shown in the mock browser chrome. */
  domain?: string;
  /** Short brand mark (org initials) shown on the notification badge. */
  brandMark?: string;
}

/**
 * Live in-app notification preview, rendered per placement. Shared by the
 * compose step and the review step so both show the same thing.
 */
export function InAppPreview({
  placement,
  title,
  body,
  ctaLabel,
  accent,
  dismissible = true,
  domain = IN_APP_DEFAULTS.appDomain,
  brandMark = IN_APP_DEFAULTS.brandMark,
}: InAppPreviewProps) {
  if (placement === "mobile-push") {
    return (
      <MobilePushCard
        title={title}
        body={body}
        accent={accent}
        brandMark={brandMark}
      />
    );
  }

  const card = (
    <NotificationCard
      title={title}
      body={body}
      ctaLabel={ctaLabel}
      accent={accent}
      dismissible={dismissible}
      brandMark={brandMark}
    />
  );

  return (
    <BrowserFrame domain={domain}>
      <div className="space-y-2" aria-hidden="true">
        <div className="h-2 w-2/3 rounded bg-muted-foreground/15" />
        <div className="h-2 w-1/2 rounded bg-muted-foreground/15" />
      </div>

      {placement === "modal" ? (
        <div className="absolute inset-0 flex items-center justify-center bg-foreground/10 p-4">
          <div className="w-full max-w-[240px]">{card}</div>
        </div>
      ) : null}
      {placement === "banner" ? (
        <div className="absolute inset-x-3 top-3">{card}</div>
      ) : null}
      {placement === "slide-in" ? (
        <div className="absolute bottom-3 right-3 w-full max-w-[220px]">
          {card}
        </div>
      ) : null}
      {placement === "inline" ? (
        <div className="mt-3 w-full max-w-[240px]">{card}</div>
      ) : null}
    </BrowserFrame>
  );
}
