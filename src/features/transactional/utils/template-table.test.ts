import { describe, expect, it } from "vitest";

import type { ChainTrigger, TemplateSummary } from "../contracts";
import {
  formatLabel,
  sentByLabel,
  templateColumns,
  versionLabel,
} from "./template-table";

const row = (over: Partial<TemplateSummary> = {}): TemplateSummary => ({
  id: "t1",
  name: "Receipt",
  alias: "receipt",
  subject: "Your receipt",
  latest_version: null,
  created_at: "",
  updated_at: "",
  archived_at: null,
  ...over,
});

const trigger = (over: Partial<ChainTrigger> = {}): ChainTrigger => ({
  id: "trg1",
  template_id: "t1",
  contract_id: "c1",
  contract_name: "Vault",
  chain: "base",
  event: "Deposit",
  min_amount: null,
  token: null,
  active: true,
  created_at: "",
  ...over,
});

describe("versionLabel", () => {
  it("says whether it is live and whether the draft moved on", () => {
    expect(versionLabel(row())).toBe("Draft, not published");
    expect(versionLabel(row({ latest_version: 3 }))).toBe("Version 3 live");
    expect(
      versionLabel(row({ latest_version: 3, has_unpublished_changes: true }))
    ).toBe("Version 3 live, with unpublished changes");
  });
});

describe("formatLabel", () => {
  it("is null until the backend says which parts the draft has", () => {
    expect(formatLabel(row())).toBeNull();
    expect(formatLabel(row({ has_html: true, has_text: true }))).toBe(
      "HTML and text"
    );
    expect(formatLabel(row({ has_html: false, has_text: true }))).toBe("Text");
    expect(formatLabel(row({ has_html: false, has_text: false }))).toBe(
      "No content yet"
    );
  });
});

describe("sentByLabel", () => {
  it("names its chain triggers, else the app once published", () => {
    expect(sentByLabel(row(), null)).toBe("Not sent yet");
    expect(sentByLabel(row({ latest_version: 1 }), null)).toBe(
      "Your app, by API or SMTP"
    );
    expect(
      sentByLabel(row({ latest_version: 1 }), [
        trigger(),
        trigger({ id: "x", template_id: "other" }),
      ])
    ).toBe("Vault · Deposit");
  });
});

describe("templateColumns", () => {
  it("shows a drafted column only once a row carries its field", () => {
    expect(templateColumns([row()])).toEqual({
      notice: false,
      format: false,
      sent: false,
    });
    expect(
      templateColumns([
        row(),
        row({ notice: "optional", has_html: true, sent_30d: 0 }),
      ])
    ).toEqual({ notice: true, format: true, sent: true });
  });
});
