import type { IdentitySecretEnvironment } from "../utils/inapp-identity";

interface IdentityEnvironmentRow {
  value: IdentitySecretEnvironment;
  label: string;
  hint: string;
}

/** One row per environment a user signing secret can exist for. */
export const IDENTITY_ENVIRONMENTS: IdentityEnvironmentRow[] = [
  {
    value: "production",
    label: "Production",
    hint: "Verifies tokens sent with your pk_live_ key.",
  },
  {
    value: "development",
    label: "Development",
    hint: "Verifies tokens sent with your pk_test_ key.",
  },
];
