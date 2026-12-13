import type { InAppPanel } from "./inapp-settings";

interface InAppSectionCopy {
  title: string;
  description: string;
  openLabel: string;
  closeLabel: string;
}

/** Header copy and toggle labels for each collapsible in-app section. */
export const INAPP_SECTION_COPY: Record<InAppPanel, InAppSectionCopy> = {
  keys: {
    title: "Publishable keys",
    description:
      "Public keys the client SDK uses to initialize in-app sessions. Secret (`sk_*`) keys live in the Developer API card, never here.",
    openLabel: "Manage keys",
    closeLabel: "Hide keys",
  },
  origins: {
    title: "Allowed origins",
    description:
      "Approve the frontends that can initialize in-app sessions and request delivery.",
    openLabel: "Manage origins",
    closeLabel: "Hide origin manager",
  },
  identity: {
    title: "Users without wallets",
    description:
      "Reach your signed-in web2 users in the browser and in your mobile app. Your server vouches for each user with a token signed by this secret; we store only a one-way hash of their ID.",
    openLabel: "Manage user signing secret",
    closeLabel: "Hide user signing secret",
  },
  test: {
    title: "Test push",
    description:
      "Send a single in-app message to a wallet to validate delivery, content, and CTA behavior.",
    openLabel: "Compose test push",
    closeLabel: "Hide test composer",
  },
};
