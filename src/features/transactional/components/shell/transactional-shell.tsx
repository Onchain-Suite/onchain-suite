"use client";

import {
  Add01Icon,
  DocumentCodeIcon,
  FlashIcon,
  InformationCircleIcon,
  LeftToRightListBulletIcon,
  Settings02Icon,
} from "@hugeicons/core-free-icons";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { Icon } from "@/components/common";
import { PageHeader } from "@/components/page/page-header";
import { type PillTab, pillTabId, PillTabs } from "@/components/page/pill-tabs";
import { Segmented } from "@/components/page/segmented";
import { Button } from "@/components/ui/button";

import { CreateTemplateDialog } from "../templates/create-template-dialog";
import {
  TransactionalProvider,
  useTransactionalPage,
} from "./transactional-context";
import type { EmailEnvironment } from "@/transactional/contracts";
import {
  SECTION_HREF,
  sectionForPath,
  type TransactionalSection,
} from "@/transactional/utils/routes";

const TABS: PillTab<TransactionalSection>[] = [
  { key: "templates", label: "Templates", icon: DocumentCodeIcon },
  { key: "triggers", label: "Triggers", icon: FlashIcon },
  { key: "logs", label: "Message log", icon: LeftToRightListBulletIcon },
  { key: "settings", label: "Settings", icon: Settings02Icon },
];

const MODES = [
  { key: "live" as const, label: "Live" },
  { key: "test" as const, label: "Test" },
];

const DESCRIPTION =
  "Receipts, login codes and notices a person needs about their own account, sent from your app by API or SMTP.";

function ModeSwitch() {
  const { mode, setMode } = useTransactionalPage();
  return (
    <Segmented<EmailEnvironment>
      label="Live or test sends"
      options={MODES}
      value={mode}
      onChange={setMode}
    />
  );
}

function TestBar() {
  const { mode } = useTransactionalPage();
  if (mode !== "test") return null;
  return (
    <p
      role="note"
      className="mb-3 flex shrink-0 items-start gap-2 rounded-lg border border-line-subtle bg-muted/40 px-3 py-2 text-[12.5px] text-ink-secondary"
    >
      <Icon
        icon={InformationCircleIcon}
        className="mt-0.5 size-3.5 shrink-0"
        aria-hidden="true"
      />
      Test mode: the message log shows test sends only, made with sk_test_ keys.
      They run every check and reach nobody.
    </p>
  );
}

/**
 * Transactional (2.7 demo layout): Templates, Triggers, Message log and
 * Settings, each its own route, under one header with the Live/Test switch
 * and "New template". The rest of the product's email plumbing stays where
 * it already is: domains in Channels, keys and webhooks in Integrations.
 */
export function TransactionalShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const active = sectionForPath(pathname);
  const [creating, setCreating] = useState(false);
  const openCreate = useCallback(() => setCreating(true), []);
  const onChange = useCallback(
    (key: TransactionalSection) => router.push(SECTION_HREF[key]),
    [router]
  );
  // A template's own page has its own header and actions.
  const onTemplatePage = /^\/transactional\/templates\/[^/]+/.test(
    pathname ?? ""
  );

  return (
    <TransactionalProvider onCreate={openCreate}>
      <div className="mx-auto flex w-full max-w-7xl flex-col md:h-full md:min-h-0">
        {onTemplatePage ? null : (
          <>
            <PageHeader
              className="mb-5 shrink-0"
              title="Transactional"
              description={DESCRIPTION}
              actions={
                <>
                  <ModeSwitch />
                  <Button size="sm" onClick={openCreate}>
                    <Icon icon={Add01Icon} className="size-4" />
                    New template
                  </Button>
                </>
              }
            />
            <TestBar />
            <PillTabs
              className="mb-3.5 shrink-0"
              name="transactional"
              label="Transactional section"
              tabs={TABS}
              value={active}
              onChange={onChange}
            />
          </>
        )}
        <div
          role={onTemplatePage ? undefined : "tabpanel"}
          aria-labelledby={
            onTemplatePage ? undefined : pillTabId("transactional", active)
          }
          className="flex min-h-0 flex-1 flex-col md:overflow-y-auto md:pr-1"
        >
          {children}
        </div>
      </div>
      <CreateTemplateDialog
        open={creating}
        onClose={() => setCreating(false)}
      />
    </TransactionalProvider>
  );
}
