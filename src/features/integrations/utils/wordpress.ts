import { isJsonObject } from "@/lib/utils";

import type {
  WordPressEndpoint,
  WordPressForm,
  WordPressFormsView,
  WordPressTestOptIn,
  WordPressTestPlugin,
  WordPressTestSummary,
} from "../contracts";
import { ConnectionsError } from "./connection-errors";
import {
  toCount,
  toLeadRoutingView,
  toNullableString as str,
  toTags,
} from "./lead-routing";

/* WordPress forms: reading the server's answers, building the URL options,
 * and saying what a test found and what each code means. Pure: no React, no
 * network. */

const PLUGINS: readonly WordPressTestPlugin[] = [
  "elementor",
  "gravity_forms",
  "fluent_forms",
  "formidable",
  "generic",
];
const OPT_INS: readonly WordPressTestOptIn[] = [
  "granted",
  "declined",
  "absent",
];

export function toWordPressTestSummary(
  raw: unknown
): WordPressTestSummary | null {
  if (!isJsonObject(raw) || typeof raw.formKey !== "string") return null;
  return {
    at: str(raw.at) ?? "",
    plugin: PLUGINS.find((p) => p === raw.plugin) ?? "generic",
    formKey: raw.formKey,
    formName: str(raw.formName),
    emailFound: raw.emailFound === true,
    walletFound: raw.walletFound === true,
    nameFound: raw.nameFound === true,
    phoneFound: raw.phoneFound === true,
    optIn: OPT_INS.find((o) => o === raw.optIn) ?? "absent",
    fieldKeys: toTags(raw.fieldKeys),
    wouldStore: raw.wouldStore === true,
  };
}

/** The endpoint, or null when there is none yet (or the body is
 *  malformed). */
export function toWordPressEndpoint(raw: unknown): WordPressEndpoint | null {
  if (!isJsonObject(raw)) return null;
  const url = str(raw.url);
  const key = str(raw.key);
  if (!url || !key) return null;
  return {
    url,
    key,
    createdAt: str(raw.createdAt) ?? "",
    deliveries: toCount(raw.deliveries),
    lastDeliveryAt: str(raw.lastDeliveryAt),
    lastTestAt: str(raw.lastTestAt),
    lastTest: toWordPressTestSummary(raw.lastTest),
    lastError: str(raw.lastError),
    lastErrorAt: str(raw.lastErrorAt),
  };
}

export function toWordPressForm(raw: unknown): WordPressForm | null {
  if (!isJsonObject(raw) || typeof raw.formKey !== "string") return null;
  return {
    formKey: raw.formKey,
    name: str(raw.name),
    leads: toCount(raw.leads),
    lastLeadAt: str(raw.lastLeadAt),
    ...toLeadRoutingView(raw),
  };
}

export function toWordPressForms(raw: unknown): WordPressFormsView {
  const r = isJsonObject(raw) ? raw : {};
  const list = Array.isArray(r.forms) ? r.forms : [];
  return {
    default: toLeadRoutingView(r.default),
    forms: list.flatMap((f) => {
      const form = toWordPressForm(f);
      return form ? [form] : [];
    }),
  };
}

/** What the backend accepts as a `?site=` or `?form=` value and a form key:
 *  1 to 64 of `A-Z a-z 0-9 _ . : -`. */
const FORM_KEY = /^[A-Za-z0-9_.:-]{1,64}$/;
export const isWordPressFormKey = (v: string): boolean => FORM_KEY.test(v);

export interface WordPressUrlOptions {
  /** Several sites share one URL: their form keys get `<site>:`. */
  site?: string;
  /** Names a form whose plugin sends no form id (WPForms, CF7). */
  form?: string;
  /** A test submission: nothing is stored. */
  test?: boolean;
}

/** The endpoint URL with its options, in the order the docs give them.
 *  Blank or invalid names are left out rather than sent. */
export function wordpressUrlWith(
  base: string,
  { site, form, test }: WordPressUrlOptions
): string {
  const params: string[] = [];
  const s = site?.trim();
  const f = form?.trim();
  if (s && isWordPressFormKey(s)) params.push(`site=${s}`);
  if (f && isWordPressFormKey(f)) params.push(`form=${f}`);
  if (test) params.push("test=1");
  if (params.length === 0) return base;
  return `${base}${base.includes("?") ? "&" : "?"}${params.join("&")}`;
}

/** What a failed WordPress settings call means. */
export function wordpressErrorText(e: unknown): string {
  if (e instanceof ConnectionsError) {
    if (e.code === "WORDPRESS_INVALID") {
      return "That change wasn't accepted. Check the list still exists and each tag is under 64 characters.";
    }
    return e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}

export interface WordPressDeliveryCopy {
  tone: "info" | "warning" | "destructive";
  text: string;
}

/** Why the last submission was refused or failed, from `lastError`. */
export function wordpressDeliveryErrorCopy(
  code: string
): WordPressDeliveryCopy {
  switch (code) {
    case "LEAD_REPLAY_QUEUED":
      return {
        tone: "info",
        text: "A lead couldn't be saved straight away. We're retrying it for up to an hour, so there's nothing to do yet.",
      };
    case "WORDPRESS_REPLAY_FAILED":
      return {
        tone: "destructive",
        text: "A lead still couldn't be saved after an hour of retries, so it was lost. The plugin doesn't send it again: check your form's own entries for it.",
      };
    case "WORDPRESS_RETRY":
      return {
        tone: "destructive",
        text: "A lead couldn't be saved and couldn't be queued for a retry, so it was lost. Most plugins don't send it again.",
      };
    case "WORDPRESS_KEY_MISMATCH":
      return {
        tone: "warning",
        text: "A submission came with the wrong key. Paste the current key into the plugin: after a rotate the old one stops working.",
      };
    case "WORDPRESS_NO_IDENTITY":
      return {
        tone: "warning",
        text: 'A submission had neither an email nor a wallet, so there was no one to save. Name the field "email" or "wallet" in the plugin\'s webhook settings.',
      };
    case "WORDPRESS_BODY_INVALID":
      return {
        tone: "warning",
        text: "A submission arrived in a shape we couldn't read. Send it as JSON or as a normal form post.",
      };
    case "WORDPRESS_REFUSED":
      return {
        tone: "warning",
        text: "A submission was refused when we tried to save it as a contact.",
      };
    default:
      return {
        tone: "warning",
        text: `The last submission failed (${code}).`,
      };
  }
}

const PLUGIN_LABEL: Record<WordPressTestPlugin, string> = {
  elementor: "Elementor",
  gravity_forms: "Gravity Forms",
  fluent_forms: "Fluent Forms",
  formidable: "Formidable",
  generic: "A form plugin",
};

/** The plugin a test looked like. WPForms and CF7 read as "A form plugin". */
export const wordpressPluginLabel = (p: WordPressTestPlugin): string =>
  PLUGIN_LABEL[p];

export interface TestFinding {
  label: string;
  found: boolean;
}

/** What a test found, one line each, in the order a contact needs them. */
export function wordpressTestFindings(t: WordPressTestSummary): TestFinding[] {
  return [
    { label: "Email", found: t.emailFound },
    { label: "Wallet", found: t.walletFound },
    { label: "Name", found: t.nameFound },
    { label: "Phone", found: t.phoneFound },
  ];
}

/** What the test says about consent, in plain words. */
export function wordpressOptInText(optIn: WordPressTestOptIn): string {
  switch (optIn) {
    case "granted":
      return "Opt-in box: ticked. A real submission like this is opted in.";
    case "declined":
      return "Opt-in box: not ticked. A real submission like this is held as pending until they confirm.";
    default:
      return "No opt-in box found. Submissions are held as pending unless you mark the form as a sign-up form.";
  }
}

/** A form's display name: its own, else its key. */
export const wordpressFormTitle = (
  f: Pick<WordPressForm, "formKey" | "name">
): string => f.name ?? `Form ${f.formKey}`;
