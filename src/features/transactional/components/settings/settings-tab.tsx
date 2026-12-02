"use client";

import {
  ArrowRight01Icon,
  Globe02Icon,
  Key01Icon,
  ServerStack01Icon,
  Settings02Icon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";

import { CopyButton } from "@/components/common/copy-button";

import { API_KEYS_HREF, DOMAINS_HREF } from "../../utils/routes";
import { SMTP_RELAY } from "../../utils/settings";
import { RetentionCard } from "./retention-card";
import { EventsPane } from "@/features/integrations/components/events/events-pane";
import { Icon, type IconSvgElement } from "@/shared/components/common/hugeicon";

const CARD = "rounded-xl border border-(--border-subtle) bg-card p-4 sm:p-5";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-(--border-subtle) py-2 last:border-0">
      <span className="w-36 shrink-0 text-[12.5px] text-(--text-tertiary)">
        {label}
      </span>
      <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-(--text-primary)">
        {value}
      </code>
      <CopyButton value={value} label={`Copy ${label.toLowerCase()}`} />
    </div>
  );
}

function GoTo({
  href,
  icon,
  title,
  body,
}: {
  href: string;
  icon: IconSvgElement;
  title: string;
  body: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-3 rounded-lg px-1 py-2 transition-colors hover:bg-(--tint-hover)"
    >
      <Icon icon={icon} className="mt-0.5 size-4 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium text-(--text-primary)">
          {title}
        </span>
        <span className="block text-[12.5px] text-(--text-tertiary)">
          {body}
        </span>
      </span>
      <Icon
        icon={ArrowRight01Icon}
        className="mt-0.5 size-4 shrink-0 text-(--text-tertiary) transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}

/**
 * Settings: retention, the SMTP relay for apps that can only speak SMTP, and
 * the two things sending depends on (a key, a verified domain), which live in
 * Integrations.
 */
export function SettingsTab() {
  return (
    <EventsPane
      icon={Settings02Icon}
      title="Settings"
      blurb="How long sent email is kept, how to send over SMTP, and where keys and domains are managed."
    >
      <div className="grid gap-4 pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className={CARD}>
          <h3 className="text-sm font-semibold text-(--text-primary)">
            Retention
          </h3>
          <p className="mt-1 mb-4 text-[12.5px] leading-relaxed text-(--text-tertiary)">
            Applies to every email in this workspace, past and future. An hourly
            job does the purging; a shorter value takes effect on its next run.
          </p>
          <RetentionCard />
        </section>

        <div className="flex flex-col gap-4">
          <section className={CARD}>
            <div className="flex items-start gap-3">
              <Icon
                icon={ServerStack01Icon}
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-(--text-primary)">
                  SMTP relay
                </h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-(--text-tertiary)">
                  For apps and tools that send over SMTP. Mail goes through the
                  same checks as the API: verified domain, limits, suppression,
                  webhooks, and it shows in Logs. The relay is rolling out; if a
                  connection is refused, it isn&apos;t on for this environment
                  yet.
                </p>
              </div>
            </div>
            <div className="mt-3">
              <Row label="Host" value={SMTP_RELAY.host} />
              {SMTP_RELAY.ports.map((p) => (
                <Row
                  key={p.port}
                  label={`Port, ${p.security}`}
                  value={String(p.port)}
                />
              ))}
              <Row label="Username" value={SMTP_RELAY.username} />
            </div>
            <p className="mt-3 text-[12.5px] leading-relaxed text-(--text-secondary)">
              <span className="font-medium text-(--text-primary)">
                Password: use an API key.
              </span>{" "}
              A <code className="font-mono">read_write</code> or{" "}
              <code className="font-mono">send_only</code> key can send; a{" "}
              <code className="font-mono">sk_test_</code> key runs every check
              and delivers nothing. Messages up to {SMTP_RELAY.maxMessageMb} MB.
              Optional headers:{" "}
              <code className="font-mono">X-OnchainSuite-Tags</code> and{" "}
              <code className="font-mono">X-OnchainSuite-Template</code>.
            </p>
          </section>

          <section className={CARD}>
            <h3 className="mb-1 text-sm font-semibold text-(--text-primary)">
              Sending needs
            </h3>
            <GoTo
              href={API_KEYS_HREF}
              icon={Key01Icon}
              title="API keys"
              body="Create, roll and revoke sk_live_ and sk_test_ keys. Prefer send_only for servers and agents."
            />
            <GoTo
              href={DOMAINS_HREF}
              icon={Globe02Icon}
              title="Sending domains"
              body="Mail is sent only from a verified domain with SPF, DKIM and DMARC."
            />
          </section>
        </div>
      </div>
    </EventsPane>
  );
}
