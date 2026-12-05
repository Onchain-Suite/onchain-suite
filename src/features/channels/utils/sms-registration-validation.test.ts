import { describe, expect, it } from "vitest";

import { problems } from "./sms-registration-validation";
import type { SmsA2pSubmission } from "@/integrations";

const VALID: SmsA2pSubmission = {
  email: "ops@acme.xyz",
  brandType: "LOW_VOLUME_STANDARD",
  business: {
    name: "Acme Labs Inc",
    type: "Corporation",
    industry: "FINTECH",
    idType: "EIN",
    idNumber: "12-3456789",
    regions: ["USA_AND_CANADA"],
    websiteUrl: "https://acme.xyz",
    companyType: "private",
  },
  representative: {
    firstName: "Ada",
    lastName: "Okafor",
    email: "ada@acme.xyz",
    phone: "+14155552671",
    title: "CEO",
    jobPosition: "CEO",
  },
  address: {
    street: "1 Market St",
    city: "SF",
    region: "CA",
    postalCode: "94105",
    country: "US",
  },
  campaign: {
    description:
      "Product updates and reward alerts for Acme users who opted in.",
    messageFlow:
      "Users enter their number in settings, tick a consent box, and reply YES.",
    samples: [
      "Acme: your weekly rewards are ready at acme.xyz. Reply STOP to opt out.",
      "Acme: staking v2 is live, details at acme.xyz/staking today.",
    ],
    hasEmbeddedLinks: true,
    hasEmbeddedPhone: false,
  },
};

const with_ = (patch: Partial<SmsA2pSubmission>): SmsA2pSubmission => ({
  ...VALID,
  ...patch,
});

describe("problems", () => {
  it("passes a complete submission", () => {
    expect(problems(VALID)).toEqual([]);
  });

  it("catches what carriers reject", () => {
    const p = problems({
      ...VALID,
      business: {
        ...VALID.business,
        websiteUrl: "acme",
        companyType: "public",
      },
      campaign: {
        ...VALID.campaign,
        description: "promos",
        samples: ["Big news friends, check it out!", ""],
      },
    });
    expect(p).toEqual(
      expect.arrayContaining([
        "Website must be a full URL, like https://acme.xyz.",
        "A public company needs its stock exchange and ticker.",
        "Describe the campaign in at least 40 characters.",
        "Add at least two sample messages.",
        'At least one sample must say how to opt out, e.g. "Reply STOP to opt out."',
      ])
    );
  });

  it("flags an empty form with every required field", () => {
    const p = problems({
      ...VALID,
      email: "",
      business: { ...VALID.business, name: "", idNumber: "", websiteUrl: "" },
      representative: {
        ...VALID.representative,
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        title: "",
      },
      address: {
        street: "",
        city: "",
        region: "",
        postalCode: "",
        country: "",
      },
    });
    expect(p).toEqual(
      expect.arrayContaining([
        "Contact email is required.",
        "Legal business name is required.",
        "Tax ID is required.",
        "Representative first name is required.",
        "Representative last name is required.",
        "Representative email is required.",
        "Representative phone is required.",
        "Representative title is required.",
        "Street is required.",
        "City is required.",
        "State or region is required.",
        "Postal code is required.",
        "Country is a 2-letter code.",
      ])
    );
  });

  it("treats whitespace-only values as missing", () => {
    expect(problems(with_({ email: "   " }))).toContain(
      "Contact email is required."
    );
  });

  it("rejects malformed websites", () => {
    for (const url of ["ftp://acme.xyz", "https://", "https://acme", "a b.c"]) {
      expect(
        problems({ ...VALID, business: { ...VALID.business, websiteUrl: url } })
      ).toContain("Website must be a full URL, like https://acme.xyz.");
    }
  });

  it("requires at least one region", () => {
    expect(
      problems({ ...VALID, business: { ...VALID.business, regions: [] } })
    ).toContain("Pick at least one region.");
  });

  it("accepts a public company only with exchange and ticker", () => {
    const pub = { ...VALID.business, companyType: "public" };
    const msg = "A public company needs its stock exchange and ticker.";
    expect(problems({ ...VALID, business: pub })).toContain(msg);
    expect(
      problems({ ...VALID, business: { ...pub, stockExchange: "NASDAQ" } })
    ).toContain(msg);
    expect(
      problems({
        ...VALID,
        business: { ...pub, stockExchange: " ", stockTicker: "ACME" },
      })
    ).toContain(msg);
    expect(
      problems({
        ...VALID,
        business: { ...pub, stockExchange: "NASDAQ", stockTicker: "ACME" },
      })
    ).not.toContain(msg);
  });

  it("validates the country code boundary", () => {
    const country = (c: string) =>
      problems({ ...VALID, address: { ...VALID.address, country: c } });
    expect(country("us")).toEqual([]);
    expect(country("U")).toContain("Country is a 2-letter code.");
    expect(country("USA")).toContain("Country is a 2-letter code.");
    expect(country("U1")).toContain("Country is a 2-letter code.");
  });

  it("enforces the 40-character campaign text boundary", () => {
    const desc = (n: number) =>
      problems({
        ...VALID,
        campaign: { ...VALID.campaign, description: "x".repeat(n) },
      });
    expect(desc(39)).toContain(
      "Describe the campaign in at least 40 characters."
    );
    expect(desc(40)).toEqual([]);
    expect(
      problems({
        ...VALID,
        campaign: { ...VALID.campaign, messageFlow: " ".repeat(50) },
      })
    ).toContain("Explain how people opt in, in at least 40 characters.");
  });

  it("enforces the 20-character sample boundary and ignores blanks", () => {
    const short = "Reply STOP now pls.";
    expect(short).toHaveLength(19);
    expect(
      problems({
        ...VALID,
        campaign: {
          ...VALID.campaign,
          samples: [short, VALID.campaign.samples[0]],
        },
      })
    ).toContain("Each sample message needs at least 20 characters.");
    expect(
      problems({
        ...VALID,
        campaign: {
          ...VALID.campaign,
          samples: [...VALID.campaign.samples, "", "  "],
        },
      })
    ).toEqual([]);
  });

  it("does not demand an opt-out line when there are no samples, only the count", () => {
    const p = problems({
      ...VALID,
      campaign: { ...VALID.campaign, samples: [] },
    });
    expect(p).toContain("Add at least two sample messages.");
    expect(p.some((m) => m.includes("opt out"))).toBe(false);
  });

  it("matches STOP as a whole word, case-insensitively", () => {
    const noStop = [
      "Acme: unstoppable rewards at acme.xyz today friends.",
      "Acme: staking v2 is live, details at acme.xyz/staking.",
    ];
    expect(
      problems({ ...VALID, campaign: { ...VALID.campaign, samples: noStop } })
    ).toContain(
      'At least one sample must say how to opt out, e.g. "Reply STOP to opt out."'
    );
    expect(
      problems({
        ...VALID,
        campaign: {
          ...VALID.campaign,
          samples: [noStop[0], "Acme: staking is live, reply stop to leave."],
        },
      })
    ).toEqual([]);
  });
});
