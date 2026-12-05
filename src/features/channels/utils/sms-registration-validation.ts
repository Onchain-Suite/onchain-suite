import type { SmsA2pSubmission } from "@/integrations";

/** The checks carriers reject on, run before anything is sent. Pure. */
export function problems(f: SmsA2pSubmission): string[] {
  const out: string[] = [];
  const need = (v: string, label: string) => {
    if (!v.trim()) out.push(`${label} is required.`);
  };
  need(f.email, "Contact email");
  need(f.business.name, "Legal business name");
  need(f.business.idNumber, "Tax ID");
  if (!/^https?:\/\/\S+\.\S+$/i.test(f.business.websiteUrl.trim())) {
    out.push("Website must be a full URL, like https://acme.xyz.");
  }
  if (f.business.regions.length === 0) out.push("Pick at least one region.");
  if (
    f.business.companyType === "public" &&
    (!f.business.stockExchange?.trim() || !f.business.stockTicker?.trim())
  ) {
    out.push("A public company needs its stock exchange and ticker.");
  }
  need(f.representative.firstName, "Representative first name");
  need(f.representative.lastName, "Representative last name");
  need(f.representative.email, "Representative email");
  need(f.representative.phone, "Representative phone");
  need(f.representative.title, "Representative title");
  need(f.address.street, "Street");
  need(f.address.city, "City");
  need(f.address.region, "State or region");
  need(f.address.postalCode, "Postal code");
  if (!/^[A-Za-z]{2}$/.test(f.address.country))
    out.push("Country is a 2-letter code.");
  if (f.campaign.description.trim().length < 40) {
    out.push("Describe the campaign in at least 40 characters.");
  }
  if (f.campaign.messageFlow.trim().length < 40) {
    out.push("Explain how people opt in, in at least 40 characters.");
  }
  const samples = f.campaign.samples.map((s) => s.trim()).filter(Boolean);
  if (samples.length < 2) out.push("Add at least two sample messages.");
  if (samples.some((s) => s.length < 20)) {
    out.push("Each sample message needs at least 20 characters.");
  }
  if (samples.length > 0 && !samples.some((s) => /\bSTOP\b/i.test(s))) {
    out.push(
      'At least one sample must say how to opt out, e.g. "Reply STOP to opt out."'
    );
  }
  return out;
}
