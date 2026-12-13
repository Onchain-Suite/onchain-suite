export interface UserProfilePreferenceField {
  id: "productUpdates" | "tips" | "marketing" | "zkIntegration";
  label: string;
  value: boolean;
  payloadKey?: string;
}

export interface UserProfileData {
  rawProfile: Record<string, unknown>;
  fullName: string;
  email: string;
  firstName: string;
  lastName: string;
  timezone: string;
  updatedAt?: string;
  passwordChangedAt?: string;
  twoFactorEnabled: boolean;
  preferences: UserProfilePreferenceField[];
}
