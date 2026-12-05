"use client";

import {
  DashboardSquare01Icon,
  DocumentCodeIcon,
  LeftToRightListBulletIcon,
  PasswordValidationIcon,
  Settings02Icon,
} from "@hugeicons/core-free-icons";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";

import { PageHeader } from "@/components/page/page-header";
import { type PillTab, pillTabId, PillTabs } from "@/components/page/pill-tabs";

import { useTransactionalCapabilities } from "@/features/transactional/hooks/use-capabilities";
import {
  isShown,
  type TransactionalPart,
} from "@/features/transactional/utils/capabilities";
import {
  SECTION_HREF,
  sectionForPath,
  type TransactionalSection,
} from "@/features/transactional/utils/routes";

const TABS: (PillTab<TransactionalSection> & { part?: TransactionalPart })[] = [
  { key: "overview", label: "Overview", icon: DashboardSquare01Icon },
  { key: "logs", label: "Logs", icon: LeftToRightListBulletIcon },
  {
    key: "templates",
    label: "Templates",
    icon: DocumentCodeIcon,
    part: "templates",
  },
  {
    key: "otp",
    label: "One-time codes",
    icon: PasswordValidationIcon,
    part: "otp",
  },
  {
    key: "settings",
    label: "Settings",
    icon: Settings02Icon,
    part: "settings",
  },
];

/**
 * Transactional (2.7): the email an app sends from its own code, one message
 * at a time, through the Email API or SMTP. Its own section because it is not
 * a campaign and not an integration. Each tab is its own route; the tabs a
 * backend doesn't serve yet (Templates, One-time codes, Settings) stay hidden
 * until their endpoint answers.
 */
export function TransactionalShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const active = sectionForPath(pathname);
  const capabilities = useTransactionalCapabilities();

  const tabs = useMemo(
    () =>
      TABS.filter(
        (t) => !t.part || isShown(capabilities[t.part]) || t.key === active
      ).map(({ part: _part, ...tab }) => tab),
    [capabilities, active]
  );

  const onChange = useCallback(
    (key: TransactionalSection) => router.push(SECTION_HREF[key]),
    [router]
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col md:h-full md:min-h-0">
      <PageHeader
        className="mb-5 shrink-0"
        title="Transactional"
        description="Email your app sends from its own code: receipts, sign-in codes, alerts. Sent through the Email API or SMTP from your verified domain."
      />
      <PillTabs
        className="mb-3.5 shrink-0"
        name="transactional"
        label="Transactional section"
        tabs={tabs}
        value={active}
        onChange={onChange}
      />
      <div
        role="tabpanel"
        aria-labelledby={pillTabId("transactional", active)}
        className="flex min-h-0 flex-1 flex-col md:overflow-y-auto md:pr-1"
      >
        {children}
      </div>
    </div>
  );
}
