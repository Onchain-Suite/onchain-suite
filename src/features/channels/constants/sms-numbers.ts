import type { SmsNumberType } from "@/integrations";

export interface CountryOption {
  code: string;
  name: string;
}

export interface NumberTypeOption {
  value: SmsNumberType;
  label: string;
}

/** Countries offered first. Twilio sells in more; the server checks each one. */
export const COUNTRIES: ReadonlyArray<CountryOption> = [
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "GB", name: "United Kingdom" },
  { code: "AU", name: "Australia" },
  { code: "IE", name: "Ireland" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "NL", name: "Netherlands" },
  { code: "SE", name: "Sweden" },
  { code: "ES", name: "Spain" },
  { code: "PL", name: "Poland" },
  { code: "BR", name: "Brazil" },
  { code: "MX", name: "Mexico" },
  { code: "ZA", name: "South Africa" },
  { code: "SG", name: "Singapore" },
  { code: "HK", name: "Hong Kong" },
];

export const TYPES: ReadonlyArray<NumberTypeOption> = [
  { value: "local", label: "Local" },
  { value: "mobile", label: "Mobile" },
  { value: "tollfree", label: "Toll-free" },
];

/** Area codes exist for North American numbers; elsewhere the field is noise. */
export const hasAreaCode = (country: string) =>
  country === "US" || country === "CA";
