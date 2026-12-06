import {
  type OnboardingContract,
  type ProjectProfile,
  type Role,
} from "../constants/guided";
import {
  DURATION_FORMATTED_COOKIE,
  DURATION_SECONDS_COOKIE,
  FLOW_VERSION,
  ONBOARDING_COMPLETE_COOKIE,
  ONBOARDING_COOKIE_MAX_AGE,
  SELECTED_ORG_COOKIE,
} from "../constants/onboarding-flow";
import { type OnboardingData } from "../types";
import { sectorGroupOf } from "./sector";

/** "2m 5s" past a minute, "45s" below. Bad input counts as zero. */
export function formatDuration(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, totalSeconds) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = Math.floor(safe % 60);
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

/** Whole seconds since the wizard clock started; a missing or garbled clock reads as "now". */
export function wizardTotalSeconds(
  startRaw: string | null,
  nowMs: number
): number {
  const parsed = startRaw ? Number(startRaw) : NaN;
  const startedAtMs = Number.isFinite(parsed) ? parsed : nowMs;
  return Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));
}

/** A one-year, site-wide `document.cookie` assignment. */
export function cookieString(name: string, value: string): string {
  return `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${ONBOARDING_COOKIE_MAX_AGE}; SameSite=Lax`;
}

export const onboardingCompleteCookie = (): string =>
  cookieString(ONBOARDING_COMPLETE_COOKIE, "1");

/** The selected-org cookie, or null when there is no usable org id. */
export function selectedOrgCookie(orgId: unknown): string | null {
  return typeof orgId === "string" && orgId.length > 0
    ? cookieString(SELECTED_ORG_COOKIE, orgId)
    : null;
}

export function durationCookies(totalSeconds: number): string[] {
  return [
    cookieString(DURATION_SECONDS_COOKIE, String(totalSeconds)),
    cookieString(DURATION_FORMATTED_COOKIE, formatDuration(totalSeconds)),
  ];
}

/** True only for an explicit boolean `true` (a string "true" or 1 does not count). */
export function isOnboardedUser(user: unknown): boolean {
  if (typeof user !== "object" || user === null) return false;
  return (
    (user as { onboardingCompleted?: unknown }).onboardingCompleted === true
  );
}

export interface FinalDataInput {
  formData: Partial<OnboardingData>;
  stepData: Partial<OnboardingData>;
  profile: ProjectProfile;
  role: Role;
  handoffInvited: boolean;
  contracts: readonly OnboardingContract[];
}

export interface FinalData extends Omit<Partial<OnboardingData>, "contracts"> {
  sectorType: ReturnType<typeof sectorGroupOf>;
  role: Role;
  handoffInvited: boolean;
  hasContractAddress: boolean;
  flowVersion: string;
  contracts?: OnboardingContract[];
}

/** Everything collected, so the server has the full picture to analyse by. */
export function buildFinalData(input: FinalDataInput): FinalData {
  const { profile, contracts } = input;
  const { contracts: _persisted, ...formData } = input.formData;
  const { contracts: _stepContracts, ...stepData } = input.stepData;
  return {
    ...formData,
    ...stepData,
    sector: profile.sector,
    sectorType: sectorGroupOf(profile.sector),
    role: input.role,
    handoffInvited: input.handoffInvited,
    hasContractAddress:
      profile.contract.trim().length > 0 || contracts.length > 0,
    flowVersion: FLOW_VERSION,
    ...(contracts.length > 0 ? { contracts: [...contracts] } : {}),
  };
}
