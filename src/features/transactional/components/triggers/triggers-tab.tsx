"use client";

import { useMemo } from "react";

import { OtpTab } from "../otp/otp-tab";
import { ChainTriggersCard } from "./chain-triggers-card";
import { FromYourAppCard } from "./from-your-app-card";
import { useTransactionalCapabilities } from "@/transactional/hooks/use-capabilities";
import { useTemplateList } from "@/transactional/hooks/use-templates";

/**
 * Triggers (2.7 demo): what sends each template. From the chain (draft T7),
 * from your app by API or SMTP, and login codes, which need no template.
 */
export function TriggersTab() {
  const capabilities = useTransactionalCapabilities();
  const templates = useTemplateList("");
  const published = useMemo(
    () =>
      (templates.data?.pages.flatMap((p) => p.data) ?? []).filter(
        (t) => t.latest_version && !t.archived_at
      ),
    [templates.data]
  );

  return (
    <div className="flex flex-col gap-4 pb-6">
      <ChainTriggersCard
        available={capabilities.triggers}
        published={published}
      />
      {capabilities.templates === "available" ? (
        <FromYourAppCard published={published} />
      ) : null}
      <div id="codes" className="scroll-mt-4">
        <OtpTab />
      </div>
    </div>
  );
}
