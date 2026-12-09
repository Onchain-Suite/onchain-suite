"use client";

import Link from "next/link";

import { Skeleton } from "@/components/ui/skeleton";

import { useSenderDomains } from "@/channels/client";
import { API_KEYS_HREF, DOMAINS_HREF } from "@/transactional/utils/routes";

const CARD = "rounded-xl border border-line-subtle bg-card p-4 sm:p-5";
const LINK = "text-link underline-offset-2 hover:underline";

/** Sending: which domains can send, and where keys live. */
export function SendingCard() {
  const { domains, query } = useSenderDomains();
  const verified = (domains ?? []).filter((d) => d.status === "verified");

  return (
    <section className={CARD} aria-labelledby="tx-sending-title">
      <h2
        id="tx-sending-title"
        className="text-sm font-semibold text-foreground"
      >
        Sending
      </h2>
      <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-tertiary">
        Mail goes out only from a verified domain with SPF, DKIM and DMARC.
      </p>
      <div className="mt-3 text-[13px]">
        {query.isPending ? (
          <Skeleton className="h-6 w-48 rounded" aria-hidden="true" />
        ) : verified.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {verified.map((d) => (
              <li
                key={d.domain}
                className="rounded-md border border-line-subtle px-2 py-0.5 font-mono text-[12px] text-foreground"
              >
                {d.domain}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-secondary">
            No verified domain yet, so nothing can be sent.
          </p>
        )}
      </div>
      <p className="mt-3 text-[12.5px] text-ink-tertiary">
        <Link href={DOMAINS_HREF} className={LINK}>
          Manage domains
        </Link>{" "}
        ·{" "}
        <Link href={API_KEYS_HREF} className={LINK}>
          API keys
        </Link>
      </p>
    </section>
  );
}
