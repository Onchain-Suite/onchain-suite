"use client";

import {
  CheckmarkCircle02Icon,
  PasswordValidationIcon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useMemo, useState } from "react";

import type { OtpPurpose } from "../../contracts/otp";
import {
  GMAIL_RULES,
  isValidOtpCode,
  mcpPrompt,
  OTP_PURPOSES,
  otpPreview,
  otpRequest,
  otpSnippet,
  SNIPPET_TABS,
  type SnippetKind,
} from "../../utils/otp";
import { API_KEYS_HREF, TRANSACTIONAL_ROUTES } from "../../utils/routes";
import { CodeBlock } from "../shell/code-block";
import { OtpPreviewCard } from "./otp-preview-card";
import { EventsPane } from "@/features/integrations/components/events/events-pane";
import { Icon } from "@/shared/components/common/hugeicon";
import { Segmented } from "@/shared/components/page/segmented";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";

const CARD = "rounded-xl border border-(--border-subtle) bg-card p-4 sm:p-5";
const LINK = "text-(--text-link) hover:text-(--text-link-hover)";

/**
 * One-time codes: why the email is shaped the way it is (Gmail's "Copy code"
 * card), what it looks like, and the one call that sends it, four ways. The
 * dashboard never sends a code; every snippet uses a placeholder key.
 */
export function OtpTab() {
  const [brand, setBrand] = useState("Acme");
  const [code, setCode] = useState("794884");
  const [ttl, setTtl] = useState("10");
  const [purpose, setPurpose] = useState<OtpPurpose>("sign_in");
  const [from, setFrom] = useState("Acme <security@acme.xyz>");
  const [to, setTo] = useState("ada@example.com");
  const [kind, setKind] = useState<SnippetKind>("curl");

  const minutes = Math.min(1440, Math.max(1, Number.parseInt(ttl, 10) || 10));
  const codeOk = isValidOtpCode(code.trim());
  const preview = useMemo(
    () => otpPreview({ brand, code, expiresInMinutes: minutes, purpose }),
    [brand, code, minutes, purpose]
  );
  const request = useMemo(
    () =>
      otpRequest({
        from,
        to,
        brand: brand.trim() || "Acme",
        code: code.trim() || "794884",
        expiresInMinutes: minutes,
        purpose,
      }),
    [from, to, brand, code, minutes, purpose]
  );
  const snippet = useMemo(() => otpSnippet(kind, request), [kind, request]);

  return (
    <EventsPane
      icon={PasswordValidationIcon}
      title="One-time codes"
      blurb="Sign-in and verification codes in one call: POST /emails/otp renders an email shaped so Gmail can offer its Copy code card."
    >
      <div className="grid gap-4 pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <section className={CARD}>
            <h3 className="text-sm font-semibold text-(--text-primary)">
              How Gmail shows a code
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-(--text-secondary)">
              Gmail puts a &ldquo;Code requested&rdquo; card with a Copy code
              button above emails it reads as a verification code. Detection is
              Google&apos;s, undocumented, and can change, so no sender can
              guarantee the card. What we control is a shape that gives it the
              best chance, and the built-in layout follows all of it:
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {GMAIL_RULES.map((rule) => (
                <li
                  key={rule}
                  className="flex gap-2 text-[13px] leading-relaxed text-(--text-secondary)"
                >
                  <Icon
                    icon={CheckmarkCircle02Icon}
                    className="mt-0.5 size-4 shrink-0 text-(--status-success-text)"
                  />
                  {rule}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[12.5px] leading-relaxed text-(--text-tertiary)">
              Each code email carries{" "}
              <code className="font-mono">Auto-Submitted: auto-generated</code>{" "}
              and the tags <code className="font-mono">kind=otp</code> and{" "}
              <code className="font-mono">purpose</code>. It goes through the
              usual limits, suppression, idempotency and webhooks, and its body
              is purged after 24 hours whatever your retention setting. To use
              your own design, pass <code className="font-mono">template</code>:
              a{" "}
              <Link href={TRANSACTIONAL_ROUTES.TEMPLATES} className={LINK}>
                template
              </Link>{" "}
              gets <code className="font-mono">code</code>,{" "}
              <code className="font-mono">brand</code>,{" "}
              <code className="font-mono">expires_at</code> and{" "}
              <code className="font-mono">link</code>, and its preview warns
              when it breaks one of the rules above.
            </p>
          </section>

          <section className={CARD}>
            <h3 className="text-sm font-semibold text-(--text-primary)">
              Send one
            </h3>
            <p className="mt-1 text-[12.5px] text-(--text-tertiary)">
              Use a{" "}
              <Link href={API_KEYS_HREF} className={LINK}>
                send_only key
              </Link>
              . An sk_test_ key runs every check and delivers nothing. The
              values below fill the snippets and the preview.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="otp-from">From</Label>
                <Input
                  id="otp-from"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="otp-to">To</Label>
                <Input
                  id="otp-to"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="otp-brand">Brand</Label>
                <Input
                  id="otp-brand"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="otp-code">Code</Label>
                <Input
                  id="otp-code"
                  className="font-mono"
                  value={code}
                  aria-invalid={!codeOk}
                  onChange={(e) => setCode(e.target.value)}
                />
                {!codeOk ? (
                  <p className="text-[12px] text-(--status-error-text)">
                    4-10 letters or digits. Digits work best.
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="otp-ttl">Expires in (minutes)</Label>
                <Input
                  id="otp-ttl"
                  inputMode="numeric"
                  value={ttl}
                  onChange={(e) => setTtl(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="otp-purpose">Purpose</Label>
                <Select
                  value={purpose}
                  onValueChange={(v) => setPurpose(v as OtpPurpose)}
                >
                  <SelectTrigger id="otp-purpose">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OTP_PURPOSES.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2.5">
              <Segmented
                label="Snippet language"
                options={SNIPPET_TABS}
                value={kind}
                onChange={setKind}
              />
              <CodeBlock code={snippet} label="Copy snippet" />
              {kind === "mcp" ? (
                <p className="text-[12.5px] leading-relaxed text-(--text-tertiary)">
                  Add this to your MCP client, then ask: &ldquo;
                  {mcpPrompt(request)}&rdquo; The agent calls{" "}
                  <code className="font-mono">send_otp</code>, a write that
                  sends mail, so clients ask before running it.
                </p>
              ) : null}
            </div>
          </section>
        </div>

        <section className={CARD}>
          <h3 className="mb-3 text-sm font-semibold text-(--text-primary)">
            Preview of the built-in layout
          </h3>
          <OtpPreviewCard preview={preview} from={from} />
        </section>
      </div>
    </EventsPane>
  );
}
