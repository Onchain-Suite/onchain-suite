/** Steps of the two-factor setup dialog. */
export type TwoFactorStep = "initial" | "password" | "qr" | "backup";

/**
 * What the password confirmation is for: enrolling/re-enrolling TOTP
 * ("enable") or turning 2FA off ("disable").
 */
export type TwoFactorAction = "enable" | "disable";
