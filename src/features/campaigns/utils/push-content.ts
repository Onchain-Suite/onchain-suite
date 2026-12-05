import type {
  CampaignPushContent,
  PushDelivery,
  PushExpiresDays,
  PushFrequency,
  PushMaxPerSession,
  PushPlacement,
  PushTrigger,
} from "@/campaigns/campaigns.service";
import {
  DEFAULT_PUSH_ACCENT,
  HEX_COLOR,
  PUSH_DELIVERIES,
  PUSH_EXPIRES,
  PUSH_FREQUENCIES,
  PUSH_MAXPER,
  PUSH_PLACEMENTS,
  PUSH_TRIGGERS,
} from "@/campaigns/constants/campaign-form";
import type { CampaignFormData } from "@/campaigns/validations";

const str = (v: unknown): string | undefined =>
  typeof v === "string" ? v : undefined;

/** Hydrate the composer form fields from a persisted `channelsContent.inapp`
 *  object, validating every enum/color/number before it reaches the form. */
export function readPushInto(
  inapp: Record<string, unknown>,
  into: Partial<CampaignFormData>
): void {
  const title = str(inapp.title);
  if (title !== undefined) into.emailSubject = title;
  const body = str(inapp.body);
  if (body !== undefined) into.pushBody = body;
  const ctaLabel = str(inapp.ctaLabel);
  if (ctaLabel !== undefined) into.pushCtaLabel = ctaLabel;
  const ctaUrl = str(inapp.ctaUrl);
  if (ctaUrl !== undefined) into.pushCtaUrl = ctaUrl;
  const placement = str(inapp.placement);
  if (placement && PUSH_PLACEMENTS.includes(placement as PushPlacement))
    into.pushPlacement = placement as PushPlacement;
  const trigger = str(inapp.trigger);
  if (trigger && PUSH_TRIGGERS.includes(trigger as PushTrigger))
    into.pushTrigger = trigger as PushTrigger;
  const frequency = str(inapp.frequency);
  if (frequency && PUSH_FREQUENCIES.includes(frequency as PushFrequency))
    into.pushFrequency = frequency as PushFrequency;
  const delivery = str(inapp.delivery);
  if (delivery && PUSH_DELIVERIES.includes(delivery as PushDelivery))
    into.pushDelivery = delivery as PushDelivery;
  const accent = str(inapp.accent);
  if (accent && HEX_COLOR.test(accent)) into.pushAccent = accent;
  if (typeof inapp.dismissible === "boolean")
    into.pushDismissible = inapp.dismissible;
  if (typeof inapp.expiresDays === "number")
    into.pushExpiresDays = String(inapp.expiresDays);
  if (typeof inapp.maxPerSession === "number")
    into.pushMaxPerSession = String(inapp.maxPerSession);
}

/** Map the composer's form values to the backend's full in-app push contract
 *  (`channelsContent.inapp`), coercing the numeric fields the form holds as
 *  strings and only sending a CTA when both label + URL are present. */
export function toPushContent(data: CampaignFormData): CampaignPushContent {
  const label = (data.pushCtaLabel ?? "").trim();
  const url = (data.pushCtaUrl ?? "").trim();
  const accent = (data.pushAccent ?? "").trim();
  const expires = Number(data.pushExpiresDays);
  const maxPer = Number(data.pushMaxPerSession);
  return {
    title: (data.emailSubject ?? "").trim(),
    body: (data.pushBody ?? "").trim(),
    // Backend requires the URL whenever a label is set, so send the CTA only as
    // a complete pair - an incomplete CTA never blocks the launch.
    ...(label && url ? { ctaLabel: label, ctaUrl: url } : {}),
    placement: data.pushPlacement,
    trigger: data.pushTrigger,
    frequency: data.pushFrequency,
    accent: HEX_COLOR.test(accent) ? accent : DEFAULT_PUSH_ACCENT,
    dismissible: data.pushDismissible,
    delivery: data.pushDelivery,
    expiresDays: PUSH_EXPIRES.includes(expires as PushExpiresDays)
      ? (expires as PushExpiresDays)
      : 14,
    maxPerSession: PUSH_MAXPER.includes(maxPer as PushMaxPerSession)
      ? (maxPer as PushMaxPerSession)
      : 1,
  };
}
