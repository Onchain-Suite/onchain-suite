import type {
  AssignableRole,
  CreateInviteBody,
} from "@/settings/organization-members.service";

/** The roles a member can be given (OWNER is never assignable). */
export const ASSIGNABLE_ROLES: readonly AssignableRole[] = [
  "ADMIN",
  "EDITOR",
  "VIEWER",
];

export const DEFAULT_INVITE_DRAFT: CreateInviteBody = {
  email: "",
  role: "EDITOR",
};

export const NO_ORGANIZATION_MESSAGE = "No organization selected";
export const INVALID_INVITE_EMAIL_MESSAGE = "Enter a valid email address";
