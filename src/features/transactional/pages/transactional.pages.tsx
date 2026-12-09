"use client";

import { EmailLogTab } from "../components/logs/email-log-tab";
import { SettingsTab } from "../components/settings/settings-tab";
import { PartGate } from "../components/shell/part-gate";
import { TemplateEditor } from "../components/templates/template-editor";
import { TemplatesTab } from "../components/templates/templates-tab";
import { TriggersTab } from "../components/triggers/triggers-tab";

/*
 * The route-level compositions of Transactional (2.7 demo layout). Each part
 * a newer backend adds sits behind its PartGate, so a direct link on an older
 * backend says so instead of failing.
 */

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

export const TransactionalTriggersPage = () => <TriggersTab />;

export const TransactionalLogsPage = () => <EmailLogTab />;

export const TransactionalSettingsPage = () => (
  <PartGate part="settings">
    <SettingsTab />
  </PartGate>
);
