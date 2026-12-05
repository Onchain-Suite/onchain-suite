import type { OtpPurpose, SendOtpInput } from "../contracts";
import { API_BASE_URL } from "@/integrations";

/*
 * One-time codes (brief NEW 2): the shape that gives Gmail's "Copy code" card
 * the best chance, a preview of the built-in layout, and the same request as
 * curl, SDK, CLI and MCP. Pure: nothing here sends.
 */

export const OTP_CODE_PATTERN = /^[A-Za-z0-9]{4,10}$/;

export const isValidOtpCode = (code: string): boolean =>
  OTP_CODE_PATTERN.test(code);

export const OTP_PURPOSES: { value: OtpPurpose; label: string }[] = [
  { value: "sign_in", label: "Sign in" },
  { value: "sign_up", label: "Sign up" },
  { value: "verify_email", label: "Verify email" },
  { value: "reset_password", label: "Reset password" },
  { value: "confirm_action", label: "Confirm an action" },
];

const PURPOSE_LINE: Record<OtpPurpose, string> = {
  sign_in: "to sign in",
  sign_up: "to finish signing up",
  verify_email: "to verify your email address",
  reset_password: "to reset your password",
  confirm_action: "to confirm this action",
};

export interface OtpPreviewInput {
  brand: string;
  code: string;
  expiresInMinutes: number;
  purpose: OtpPurpose;
}

export interface OtpPreview {
  subject: string;
  /** The text/plain part, which leads with the code sentence. */
  text: string;
  /** The body as lines, for the on-screen preview. */
  lead: string;
  code: string;
  expiry: string;
  footer: string;
}

const minutes = (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`;

/**
 * The built-in layout, as the backend renders it per the brief: the subject
 * states the code, the code appears once on its own line, then one expiry
 * line, and nothing else that looks like a code. This is an approximation for
 * the page; the email itself is rendered by the API.
 */
export function otpPreview(input: OtpPreviewInput): OtpPreview {
  const brand = input.brand.trim() || "Acme";
  const code = input.code.trim() || "794884";
  const ttl = Math.max(1, Math.round(input.expiresInMinutes) || 10);
  const subject = `Your ${brand} verification code is ${code}`;
  const lead = `Use this code ${PURPOSE_LINE[input.purpose]} at ${brand}:`;
  const expiry = `It expires in ${minutes(ttl)}. If you didn't ask for it, you can ignore this email.`;
  const footer = `Sent by ${brand}. Never share this code with anyone.`;
  return {
    subject,
    text: `${subject}.\n\n${code}\n\n${expiry}\n\n${footer}`,
    lead,
    code,
    expiry,
    footer,
  };
}

/** What Gmail looks for, as a checklist. Ours to follow; detection is Google's. */
export const GMAIL_RULES: string[] = [
  "The subject states it: “Your {brand} verification code is {code}”.",
  "The code appears once in the body, as plain text on its own line, never in an image or split across tags.",
  "The plain-text part leads with the code sentence.",
  "One clear expiry line, and no other numbers that look like codes (order numbers, phone numbers).",
  "Sent from a verified domain with SPF, DKIM and aligned DMARC, from the same sender every time.",
];

export interface OtpRequestParams {
  from: string;
  to: string;
  brand: string;
  code: string;
  expiresInMinutes: number;
  purpose: OtpPurpose;
}

/** The request every snippet makes. */
export function otpRequest(input: OtpRequestParams): SendOtpInput {
  return {
    from: input.from,
    to: input.to,
    code: input.code,
    brand: input.brand,
    expires_in_minutes: input.expiresInMinutes,
    purpose: input.purpose,
  };
}

export type SnippetKind = "curl" | "sdk" | "cli" | "mcp";

export const SNIPPET_TABS: { key: SnippetKind; label: string }[] = [
  { key: "curl", label: "curl" },
  { key: "sdk", label: "SDK" },
  { key: "cli", label: "CLI" },
  { key: "mcp", label: "MCP" },
];

/** Single-quote a value for a POSIX shell. */
const shellQuote = (v: string) => `'${v.replace(/'/g, `'\\''`)}'`;

/** The same send, ready to paste. The key is always a placeholder, never a real one. */
export function otpSnippet(kind: SnippetKind, req: SendOtpInput): string {
  if (kind === "curl") {
    const body = JSON.stringify(req, null, 2);
    return [
      `curl ${API_BASE_URL}/emails/otp \\`,
      '  -H "Authorization: Bearer $ONCHAINSUITE_API_KEY" \\',
      '  -H "Content-Type: application/json" \\',
      `  -d ${shellQuote(body)}`,
    ].join("\n");
  }
  if (kind === "sdk") {
    const args = JSON.stringify(req, null, 2)
      .replace(/"([a-z_]+)":/g, "$1:")
      .replace(/\n/g, "\n  ");
    return [
      'import { OnchainSuiteServer } from "@onchainsuite/sdk/server";',
      "",
      "// Reads ONCHAINSUITE_API_KEY. A send_only key is all this needs.",
      "const onchain = new OnchainSuiteServer();",
      "",
      `const { id } = await onchain.emails.sendOtp(${args});`,
    ].join("\n");
  }
  if (kind === "cli") {
    return [
      "onchainsuite otp send \\",
      `  --from ${shellQuote(req.from)} \\`,
      `  --to ${shellQuote(req.to)} \\`,
      `  --brand ${shellQuote(req.brand)} \\`,
      `  --code ${shellQuote(req.code)} \\`,
      `  --expires-in ${req.expires_in_minutes} \\`,
      `  --purpose ${req.purpose}`,
    ].join("\n");
  }
  return JSON.stringify(
    {
      mcpServers: {
        onchainsuite: {
          command: "npx",
          args: ["-y", "@onchainsuite/mcp"],
          env: { ONCHAINSUITE_API_KEY: "sk_test_..." },
        },
      },
    },
    null,
    2
  );
}

/** The sentence under the MCP config: what to ask the agent for. */
export function mcpPrompt(req: SendOtpInput): string {
  return `Use send_otp to email ${req.to} the ${req.brand} code ${req.code} (${req.purpose.replace(/_/g, " ")}), valid for ${minutes(req.expires_in_minutes)}, from ${req.from}.`;
}
