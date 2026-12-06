import type { SmsA2pSubmission } from "@/integrations";

export type SmsRegistrationSection =
  "business" | "representative" | "address" | "campaign";

/** Merge a partial update into one object section of the form. */
export function patchSection<K extends SmsRegistrationSection>(
  form: SmsA2pSubmission,
  key: K,
  patch: Partial<SmsA2pSubmission[K]>
): SmsA2pSubmission {
  return { ...form, [key]: { ...form[key], ...patch } };
}

/** Tick or untick one operating region. */
export function withRegion(
  form: SmsA2pSubmission,
  region: string,
  on: boolean
): SmsA2pSubmission {
  const regions = on
    ? [...form.business.regions, region]
    : form.business.regions.filter((r) => r !== region);
  return patchSection(form, "business", { regions });
}

/** Replace the sample message at `index`. */
export function withSample(
  form: SmsA2pSubmission,
  index: number,
  value: string
): SmsA2pSubmission {
  return patchSection(form, "campaign", {
    samples: form.campaign.samples.map((x, j) => (j === index ? value : x)),
  });
}

/** Append an empty sample message slot. */
export function withSampleAdded(form: SmsA2pSubmission): SmsA2pSubmission {
  return patchSection(form, "campaign", {
    samples: [...form.campaign.samples, ""],
  });
}

/** The request body: country upper-cased, blank samples dropped. */
export function toSubmissionBody(form: SmsA2pSubmission): SmsA2pSubmission {
  return {
    ...form,
    address: { ...form.address, country: form.address.country.toUpperCase() },
    campaign: {
      ...form.campaign,
      samples: form.campaign.samples.map((x) => x.trim()).filter(Boolean),
    },
  };
}
