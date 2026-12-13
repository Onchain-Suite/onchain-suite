import type { IdentitySecretEnvironment } from "./inapp-identity";

export type RotateStep = "confirm" | "rotate";

/**
 * Rotating a live secret breaks every token already signed with it, so the
 * first click on a configured environment only asks; the second one rotates.
 * An environment with no secret yet is created in one click.
 */
export const nextRotateStep = (
  confirming: IdentitySecretEnvironment | null,
  environment: IdentitySecretEnvironment,
  configured: boolean
): RotateStep =>
  configured && confirming !== environment ? "confirm" : "rotate";
