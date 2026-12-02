"use client";

import { EmailLogTab } from "../components/logs/email-log-tab";
import { OtpTab } from "../components/otp/otp-tab";
import { OverviewTab } from "../components/overview/overview-tab";
import { SettingsTab } from "../components/settings/settings-tab";
import { PartGate } from "../components/shell/part-gate";
import { TemplateEditor } from "../components/templates/template-editor";
import { TemplatesTab } from "../components/templates/templates-tab";

/*
 * The route-level compositions of Transactional. Each part a newer backend
 * adds sits behind its PartGate, so a direct link on an older backend says
 * so instead of failing.
 */

export const TransactionalOverviewPage = () => <OverviewTab />;

export const TransactionalLogsPage = () => <EmailLogTab />;

export const TransactionalTemplatesPage = () => (
  <PartGate part="templates">
    <TemplatesTab />
  </PartGate>
);

export const TransactionalTemplatePage = ({ id }: { id: string }) => (
  <PartGate part="templates">
    <TemplateEditor idOrAlias={id} />
  </PartGate>
);

export const TransactionalOtpPage = () => (
  <PartGate part="otp">
    <OtpTab />
  </PartGate>
);

export const TransactionalSettingsPage = () => (
  <PartGate part="settings">
    <SettingsTab />
  </PartGate>
);
