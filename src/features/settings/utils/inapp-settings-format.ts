import { isJsonObject } from "@/lib/utils";

import type { InAppEnvironment } from "@/settings/utils/inapp-status";

export const maskKey = (key: string) => {
  if (!key) return "";
  if (key.length <= 10) return `${key.slice(0, 2)}••••••`;
  return `${key.slice(0, 8)}••••••••••••••••`;
};

const trimmedString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

/** Active org id from the auth session, falling back to the org cookie. */
export const resolveInAppOrgId = (
  session: unknown,
  cookieOrgId: string | null | undefined
): string | null => {
  if (isJsonObject(session)) {
    const s = session as Record<string, unknown>;
    const nested = isJsonObject(s.session)
      ? (s.session as Record<string, unknown>)
      : null;
    const fromSession = trimmedString(
      nested?.activeOrganizationId ??
        nested?.organizationId ??
        s.activeOrganizationId ??
        s.organizationId
    );
    if (fromSession) return fromSession;
  }
  return trimmedString(cookieOrgId);
};

export interface OriginRequestBody {
  origin: string;
  environment: InAppEnvironment;
}

export const buildOriginRequestBody = (
  input: string,
  environment: InAppEnvironment
): OriginRequestBody => {
  const raw = input.trim();
  if (!raw) throw new Error("Origin is required");
  const origin =
    raw.startsWith("http://") || raw.startsWith("https://")
      ? raw
      : `https://${raw}`;
  return { origin: new URL(origin).origin, environment };
};

export interface TestPushDraft {
  walletAddress: string;
  title: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
}

export const EMPTY_TEST_PUSH_DRAFT: TestPushDraft = {
  walletAddress: "",
  title: "",
  body: "",
  ctaLabel: "",
  ctaUrl: "",
};

export const buildTestPushPayload = (
  draft: TestPushDraft
): Record<string, unknown> => {
  const walletAddress = draft.walletAddress.trim();
  if (!walletAddress) throw new Error("Wallet address is required");
  const title = draft.title.trim();
  const body = draft.body.trim();
  if (!title || !body) throw new Error("Title and body are required");
  const payload: Record<string, unknown> = { walletAddress, title, body };
  if (draft.ctaLabel.trim()) payload.ctaLabel = draft.ctaLabel.trim();
  if (draft.ctaUrl.trim()) payload.ctaUrl = draft.ctaUrl.trim();
  return payload;
};
