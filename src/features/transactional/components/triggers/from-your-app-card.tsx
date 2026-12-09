"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { CopyButton } from "@/components/common/copy-button";

import { useTransactionalPage } from "../shell/transactional-context";
import { useSenderDomains } from "@/channels/client";
import { API_BASE_URL } from "@/integrations";
import type { TemplateSummary } from "@/transactional/contracts";
import { useTemplate } from "@/transactional/hooks/use-templates";
import { API_KEYS_HREF } from "@/transactional/utils/routes";
import { curlSnippet, smtpRows } from "@/transactional/utils/snippets";

const CARD = "rounded-xl border border-line-subtle bg-card p-4 sm:p-5";
const LINK = "text-link underline-offset-2 hover:underline";

export interface FromYourAppCardProps {
  published: TemplateSummary[];
}

/**
 * "From your app": the exact `POST /emails` call for a published template,
 * with the key for the page's mode, and the SMTP settings for apps that
 * already speak SMTP.
 */
export function FromYourAppCard({ published }: FromYourAppCardProps) {
  const { mode } = useTransactionalPage();
  const [selected, setSelected] = useState<string>("");
  useEffect(() => {
    if (!selected && published[0]) setSelected(published[0].id);
  }, [published, selected]);
  const summary = published.find((t) => t.id === selected) ?? null;
  // The variables live on the template, not the list row.
  const detail = useTemplate(summary ? summary.id : null);
  const { domains } = useSenderDomains();
  const domain = (domains ?? []).find((d) => d.status === "verified")?.domain;
  const from = domain
    ? `Your app <hello@${domain}>`
    : "Your app <hello@your-domain.com>";

  const snippet = useMemo(
    () =>
      summary
        ? curlSnippet({
            baseUrl: API_BASE_URL,
            mode,
            from,
            template: {
              id: summary.id,
              alias: summary.alias,
              variables: detail.data?.draft.variables,
            },
          })
        : null,
    [summary, mode, from, detail.data]
  );

  return (
    <section className={CARD} aria-labelledby="tx-app-title">
      <h2 id="tx-app-title" className="text-sm font-semibold text-foreground">
        From your app
      </h2>
      <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-tertiary">
        Call the API with a published template&apos;s alias, or point your
        app&apos;s SMTP at us. Use an{" "}
        <Link href={API_KEYS_HREF} className={LINK}>
          API key
        </Link>
        :{" "}
        {mode === "test"
          ? "sk_test_ keys reach nobody"
          : "sk_live_ keys deliver"}
        .
      </p>

      {published.length ? (
        <div className="mt-3 flex flex-col gap-2">
          <label className="flex items-center gap-2 text-[12.5px] text-ink-secondary">
            Template
            <select
              className="h-8 rounded-md border border-input bg-transparent px-2 text-[12.5px]"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              {published.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          {snippet ? (
            <div className="relative">
              <pre className="overflow-x-auto rounded-lg border border-line-subtle bg-muted/40 p-3 pr-10 font-mono text-[12px] leading-relaxed text-foreground">
                {snippet}
              </pre>
              <div className="absolute top-2 right-2">
                <CopyButton value={snippet} label="Copy request" />
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="mt-3 text-[12.5px] text-ink-tertiary">
          Publish a template to get its request here.
        </p>
      )}

      <h3 className="mt-4 text-[13px] font-semibold text-foreground">SMTP</h3>
      <dl className="mt-1.5 grid grid-cols-[96px_minmax(0,1fr)] gap-x-3 gap-y-1 text-[12.5px]">
        {smtpRows(mode).map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-ink-tertiary">{k}</dt>
            <dd className="font-mono text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[12px] text-ink-tertiary">
        SMTP sends raw messages, not templates. If the server refuses the
        connection, SMTP is not switched on for this environment yet: use the
        API.
      </p>
    </section>
  );
}
