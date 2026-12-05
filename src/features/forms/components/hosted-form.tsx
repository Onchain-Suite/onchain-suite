"use client";

import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { hugeicon } from "@/components/common";
import {
  isTurnstileConfigured,
  type TurnstileHandle,
  TurnstileWidget,
} from "@/components/ui/turnstile-widget";

import {
  type CaptureFieldSpec,
  type FormDisplaySettings,
  readFormMeta,
} from "../forms.service";
import { useFormFunnel } from "../hooks/use-form-funnel";
import { FormRenderer } from "./form-renderer";

const CheckCircleIcon = hugeicon(CheckmarkCircle02Icon, "CheckCircleIcon");

/** A URL is safe to redirect to only if it's http(s) or a same-origin path. */
function safeRedirect(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? url
      : null;
  } catch {
    return null;
  }
}

interface Eip1193RequestArgs {
  method: string;
  params?: unknown[];
}

/** Minimal EIP-1193 provider surface we rely on (no wallet SDK). */
interface Eip1193Provider {
  request(args: Eip1193RequestArgs): Promise<unknown>;
}
function getInjectedProvider(): Eip1193Provider | null {
  if (typeof window === "undefined") return null;
  const eth = (window as unknown as { ethereum?: Eip1193Provider }).ethereum;
  return eth ?? null;
}

/**
 * Pull a human-readable string out of an API error payload. Backends return the
 * error as a plain string OR a nested object ({ error: { message } }); passing
 * the object straight to `new Error()` renders the dreaded "[object Object]".
 */
function errText(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object") {
    const root = payload as { error?: unknown; message?: unknown };
    const candidate = root.error ?? root.message;
    if (typeof candidate === "string" && candidate.trim()) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested = (candidate as { message?: unknown }).message;
      if (typeof nested === "string" && nested.trim()) return nested;
    }
  }
  return fallback;
}

export interface HostedFormConfig {
  token: string;
  name: string;
  fields: CaptureFieldSpec[];
  settings: Record<string, unknown>;
  display: FormDisplaySettings;
  zkEnabled: boolean;
  /**
   * Form-level GDPR consent gate (backend `requireConsent`). Enforced on submit
   * server-side regardless of the field list, so when it's on the page must show
   * a consent checkbox - see `effectiveFields` below.
   */
  requireConsent?: boolean;
  /** The exact consent copy to show (and record as the proof snapshot). */
  consentText?: string | null;
}

interface WalletProof {
  address: string;
  signature: string;
  nonce: string;
}

/**
 * Interactive hosted form for `/f/[token]`. Wallet connect is a light EIP-1193
 * flow (request accounts → fetch nonce → `personal_sign`), with no wallet SDK.
 * X / Farcaster linking opens the backend OAuth flow in a popup and listens for
 * the callback's postMessage. Submission POSTs to the public proxy.
 */
export function HostedForm({ config }: { config: HostedFormConfig }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [wallet, setWallet] = useState<WalletProof | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [linked, setLinked] = useState<Record<string, boolean>>({});
  const [linkedHandles, setLinkedHandles] = useState<Record<string, string>>(
    {}
  );
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  // Backend returns pendingConfirmation:true when double opt-in is on and the
  // contact must click a confirmation link before they actually join. Telling
  // someone they are subscribed when they are not is how that email gets ignored.
  const [pendingConfirmation, setPendingConfirmation] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const turnstileRef = useRef<TurnstileHandle>(null);
  const popupRef = useRef<Window | null>(null);

  // Listen for the OAuth callback popup posting back a linked channel.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const data = e.data as {
        type?: string;
        channel?: string;
        handle?: string;
      } | null;
      const channel = data?.channel;
      if (data?.type !== "onchain-form-link" || !channel) return;
      setLinked((p) => ({ ...p, [channel]: true }));
      const { handle } = data;
      if (handle) {
        setLinkedHandles((p) => ({ ...p, [channel]: handle }));
      }
      popupRef.current?.close();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Funnel beacon: a `view` on mount, a `start` on the first interaction.
  const markStarted = useFormFunnel(config.token);

  // The fields the page actually renders. When the form carries a form-level
  // consent requirement but no explicit `consent` field, synthesize the
  // checkbox: the backend rejects a require-consent submission that arrives
  // without `consent: true`, so without this the form would render fine and then
  // silently fail every submission.
  const effectiveFields = useMemo<CaptureFieldSpec[]>(() => {
    const fields = config.fields ?? [];
    const hasConsent = fields.some((f) => (f.type ?? "text") === "consent");
    if (config.requireConsent && !hasConsent) {
      return [
        ...fields,
        {
          key: "__consent",
          type: "consent",
          required: true,
          ...(config.consentText ? { label: config.consentText } : {}),
        } as CaptureFieldSpec,
      ];
    }
    return fields;
  }, [config.fields, config.requireConsent, config.consentText]);

  const hasField = useCallback(
    (type: string) => effectiveFields.some((f) => (f.type ?? "text") === type),
    [effectiveFields]
  );

  const connectWallet = useCallback(async () => {
    setError(null);
    const provider = getInjectedProvider();
    if (!provider) {
      setError("No wallet detected. Install a browser wallet to continue.");
      return;
    }
    setConnecting(true);
    try {
      const accounts = (await provider.request({
        method: "eth_requestAccounts",
      })) as string[];
      const address = accounts?.[0];
      if (!address) throw new Error("No account returned by the wallet.");

      // The address is the identity we need - capture it up front so a connected
      // wallet is never lost to a hiccup in the optional ownership proof below.
      setWallet({ address, signature: "", nonce: "" });

      // Best-effort signature proof (nonce -> personal_sign). If the
      // verification service is unavailable we keep the address-only connection
      // rather than failing the whole connect.
      try {
        const nonceRes = await fetch(
          `/api/forms/${encodeURIComponent(config.token)}/nonce?wallet=${address}`
        );
        const noncePayload = (await nonceRes.json().catch(() => ({}))) as {
          nonce?: string;
          message?: string;
          data?: { nonce?: string; message?: string };
        };
        const nonce = noncePayload.nonce ?? noncePayload.data?.nonce ?? "";
        if (nonceRes.ok && nonce) {
          const message =
            noncePayload.message ??
            noncePayload.data?.message ??
            `Sign in to ${config.name}: ${nonce}`;
          const signature = (await provider.request({
            method: "personal_sign",
            params: [message, address],
          })) as string;
          setWallet({ address, signature, nonce });
        }
      } catch {
        // Signature declined or verification unavailable - the connected
        // address still stands; submission proceeds with it.
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Wallet connection failed.";
      // 4001 = user rejected the connection request
      setError(
        msg.includes("4001") || msg.toLowerCase().includes("reject")
          ? "Wallet connection was rejected."
          : msg
      );
    } finally {
      setConnecting(false);
    }
  }, [config.token, config.name]);

  const linkChannel = useCallback(
    (type: "x" | "farcaster") => {
      const w = 520;
      const h = 640;
      const left = window.screenX + (window.outerWidth - w) / 2;
      const top = window.screenY + (window.outerHeight - h) / 2;
      popupRef.current = window.open(
        `/api/forms/${encodeURIComponent(config.token)}/oauth/${type}`,
        "onchain-oauth",
        `width=${w},height=${h},left=${left},top=${top}`
      );
    },
    [config.token]
  );

  const submit = useCallback(async () => {
    setError(null);

    if (hasField("wallet") && !wallet) {
      setError("Connect your wallet to continue.");
      return;
    }
    const consentField = effectiveFields.find(
      (f) => (f.type ?? "text") === "consent"
    );
    if (consentField && !consent) {
      setError("Please accept the consent to continue.");
      return;
    }
    // The exact wording shown, recorded verbatim as the lawful-basis proof.
    const shownConsentText = consentField
      ? (consentField.label ??
        config.consentText ??
        config.display.consentLabel)
      : null;
    for (const field of effectiveFields) {
      const type = field.type ?? "text";
      if (!field.required) continue;
      if (type === "email" || type === "text") {
        if (!values[field.key]?.trim()) {
          setError(`${field.label ?? field.key} is required.`);
          return;
        }
      }
    }
    if (isTurnstileConfigured() && !captchaToken) {
      setError("Please complete the verification below.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/forms/${encodeURIComponent(config.token)}/submit`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            fields: values,
            consent,
            ...(shownConsentText ? { consentText: shownConsentText } : {}),
            wallet: wallet
              ? {
                  address: wallet.address,
                  signature: wallet.signature,
                  nonce: wallet.nonce,
                }
              : null,
            channels: linkedHandles,
            // Bot gate - verified server-side on the public submit route.
            turnstileToken: captchaToken,
          }),
        }
      );
      const payload = (await res.json().catch(() => ({}))) as {
        error?: unknown;
        pendingConfirmation?: boolean;
      };
      if (!res.ok) throw new Error(errText(payload, "Submission failed."));
      const pending = payload.pendingConfirmation === true;
      setPendingConfirmation(pending);

      // Honor the form's "redirect on submit" completion mode. Skip it while a
      // double opt-in confirmation is still pending - that person needs to see
      // the "check your email" message, not get bounced away.
      const after = readFormMeta(config.settings).afterSubmit;
      const redirect =
        !pending && after?.onCompletion === "redirect"
          ? safeRedirect(after.redirectUrl ?? "")
          : null;
      if (redirect) {
        window.location.assign(redirect);
        return;
      }
      setDone(true);
    } catch (e) {
      turnstileRef.current?.reset(); // single-use token spent on the attempt
      setError(e instanceof Error ? e.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }, [
    captchaToken,
    effectiveFields,
    config.token,
    config.settings,
    config.consentText,
    config.display,
    values,
    consent,
    wallet,
    linkedHandles,
    hasField,
  ]);

  if (done) {
    return (
      <div className="dark mx-auto w-full max-w-md rounded-2xl border border-border bg-background p-8 text-center text-foreground">
        <CheckCircleIcon
          className="mx-auto size-12 text-success"
          aria-hidden="true"
        />
        {pendingConfirmation ? (
          <>
            <h2 className="mt-4 text-xl font-bold">Check your email</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Almost there. Click the confirmation link we just emailed you to
              finish subscribing.
            </p>
          </>
        ) : (
          <>
            <h2 className="mt-4 text-xl font-bold">You&apos;re in</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {config.display.successMessage ??
                "Thanks - watch your inbox for what's next."}
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <div
      style={{ display: "contents" }}
      onFocusCapture={markStarted}
      onChangeCapture={markStarted}
    >
      <FormRenderer
        name={config.name}
        fields={effectiveFields}
        settings={config.settings}
        zkEnabled={config.zkEnabled}
        live={{
          values,
          onChange: (key, value) => setValues((p) => ({ ...p, [key]: value })),
          walletAddress: wallet?.address ?? null,
          onConnectWallet: connectWallet,
          connectingWallet: connecting,
          linkedChannels: linked,
          onLinkChannel: linkChannel,
          consent,
          onConsent: setConsent,
          onSubmit: submit,
          submitting,
          error,
          // Dark theme to match the hosted page; sits above the submit button.
          captcha: (
            <TurnstileWidget
              ref={turnstileRef}
              action="form_submit"
              onVerify={setCaptchaToken}
              theme="dark"
            />
          ),
        }}
      />
    </div>
  );
}
