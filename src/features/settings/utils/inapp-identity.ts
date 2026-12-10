import { isJsonObject } from "@/lib/utils";

/** Environments a user signing secret exists for (mirrors publishable keys). */
export type IdentitySecretEnvironment = "production" | "development";

export interface IdentitySecretState {
  configured: boolean;
  /** Last 4 characters of the secret, never the secret itself. */
  hint: string | null;
  rotatedAt: string | null;
}

export type IdentitySecretStatus = Record<
  IdentitySecretEnvironment,
  IdentitySecretState
>;

/** A freshly created secret: returned once by the rotate call, never again. */
export interface RotatedIdentitySecret {
  environment: IdentitySecretEnvironment;
  secret: string;
}

const EMPTY: IdentitySecretState = {
  configured: false,
  hint: null,
  rotatedAt: null,
};

const unwrap = (raw: unknown): unknown =>
  isJsonObject(raw) && isJsonObject(raw.data) ? raw.data : raw;

const normalizeState = (raw: unknown): IdentitySecretState => {
  if (!isJsonObject(raw)) return EMPTY;
  return {
    configured: raw.configured === true,
    hint: typeof raw.hint === "string" && raw.hint ? raw.hint : null,
    rotatedAt:
      typeof raw.rotatedAt === "string" && raw.rotatedAt ? raw.rotatedAt : null,
  };
};

/** `GET /integrations/inapp/identity` → one state per environment. */
export const normalizeIdentitySecretStatus = (
  raw: unknown
): IdentitySecretStatus => {
  const body = unwrap(raw);
  if (!isJsonObject(body)) return { production: EMPTY, development: EMPTY };
  return {
    production: normalizeState(body.production),
    development: normalizeState(body.development),
  };
};

/** `POST .../secret/rotate` → the one-time secret, or null if absent. */
export const normalizeRotatedSecret = (
  raw: unknown,
  environment: IdentitySecretEnvironment
): RotatedIdentitySecret | null => {
  const body = unwrap(raw);
  if (!isJsonObject(body) || typeof body.secret !== "string" || !body.secret)
    return null;
  return { environment, secret: body.secret };
};

/** Node example for the client's server, shown next to the secret. */
export const USER_TOKEN_SNIPPET = `// Your server, after the user logs in (npm i jose)
import { SignJWT } from "jose";

const secret = new TextEncoder().encode(process.env.ONCHAINSUITE_USER_SECRET);

export const userToken = (userId) =>
  new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId)) // your own user ID, never an email
    .setExpirationTime("1h") // at most 30 days
    .sign(secret);

// Browser or app: send the user ID and the token to the SDK.
// POST /api/v1/inapp/identify  { userId, userToken }`;
