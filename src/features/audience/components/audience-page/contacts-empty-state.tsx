import {
  ClipboardListIcon,
  Upload04Icon,
  UserGroupIcon as UserGroupGlyph,
} from "@hugeicons/core-free-icons";
import { memo } from "react";

import { hugeicon, SectionEmpty } from "@/components/common";

import { PRIVATE_ROUTES } from "@/config/app-routes";

import {
  CONTACTS_EMPTY_PREVIEW_COLUMNS,
  IMPORT_EXPORT_HREF,
} from "@/audience/constants/audience-page";

const ArrowUpTrayIcon = hugeicon(Upload04Icon, "ArrowUpTrayIcon");
const ClipboardDocumentListIcon = hugeicon(
  ClipboardListIcon,
  "ClipboardDocumentListIcon"
);
const UserGroupIcon = hugeicon(UserGroupGlyph, "UserGroupIcon");

/** Shown on the Contacts tab when the audience has no contacts yet. */
export const ContactsEmptyState = memo(function ContactsEmptyState() {
  return (
    <SectionEmpty
      icon={UserGroupIcon}
      title="No one here yet"
      body="Your audience is everyone you can reach: contacts you import, people who sign up through a form, and wallets that connect to your app. Start with a CSV or a form."
      waits={false}
      action={{
        label: "Import contacts",
        href: IMPORT_EXPORT_HREF,
        icon: ArrowUpTrayIcon,
      }}
      secondary={{
        label: "Build a sign-up form",
        href: PRIVATE_ROUTES.FORMS,
        icon: ClipboardDocumentListIcon,
      }}
      onChain="Your holders can join them too, once a contract is indexed."
      preview={{ kind: "table", columns: CONTACTS_EMPTY_PREVIEW_COLUMNS }}
    />
  );
});
