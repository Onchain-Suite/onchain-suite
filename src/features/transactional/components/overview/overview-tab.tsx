"use client";

import {
  ArrowRight01Icon,
  DocumentCodeIcon,
  Key01Icon,
  PasswordValidationIcon,
} from "@hugeicons/core-free-icons";
import Link from "next/link";

import { Icon, type IconSvgElement } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { Notice } from "../shell/notice";
import { StatTile } from "./stat-tile";
import { toEmailFailure } from "@/features/transactional/emails.service";
import { useTransactionalCapabilities } from "@/features/transactional/hooks/use-capabilities";
import { useTodayOverview } from "@/features/transactional/hooks/use-overview";
import { isShown } from "@/features/transactional/utils/capabilities";
import { emailErrorCopy } from "@/features/transactional/utils/email-log";
import {
  deliveredShare,
  OVERVIEW_SAMPLE,
  overviewAnswer,
} from "@/features/transactional/utils/overview";
import {
  API_KEYS_HREF,
  TRANSACTIONAL_ROUTES,
} from "@/features/transactional/utils/routes";

const n = (v: number) => v.toLocaleString("en-US");

function NextStep({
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
      className="group flex items-start gap-3 rounded-xl border border-line-subtle bg-card px-4 py-3.5 transition-colors hover:bg-tint-hover"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon icon={icon} className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-foreground">
          {title}
        </span>
        <span className="mt-0.5 block text-[12.5px] leading-relaxed text-ink-tertiary">
          {body}
        </span>
      </span>
      <Icon
        icon={ArrowRight01Icon}
        className="mt-1 size-4 shrink-0 text-ink-tertiary transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}

/**
 * Overview: today's API email in four numbers, then where to go next. The log
 * has no summary endpoint, so the numbers are counted here from one page of
 * today's log, and say so when there was more than one page.
 */
export function OverviewTab() {
  const query = useTodayOverview();
  const capabilities = useTransactionalCapabilities();
  const s = query.summary;

  let numbers: React.ReactNode;
  if (!query.organizationId) {
    numbers = <Notice>Choose a workspace to see its emails.</Notice>;
  } else if (query.isPending) {
    numbers = (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[104px] rounded-xl" />
        ))}
      </div>
    );
  } else if (query.isError || !s) {
    const failure = toEmailFailure(query.error);
    const copy = emailErrorCopy(failure);
    numbers = (
      <Notice
        title={copy.title}
        tone={failure?.code === "SENDING_SUSPENDED" ? "error" : "default"}
        action={
          failure?.status === 403 ? null : (
            <Button variant="outline" size="sm" onClick={() => query.refetch()}>
              Retry
            </Button>
          )
        }
      >
        {copy.body}
      </Notice>
    );
  } else {
    const share = deliveredShare(s);
    numbers = (
      <>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="Sent today"
            value={`${n(s.emails)}${s.partial ? "+" : ""}`}
            note={`${n(s.recipients)} ${s.recipients === 1 ? "recipient" : "recipients"}`}
          />
          <StatTile
            label="Delivered"
            value={n(s.delivered)}
            note={share ? `${share} of settled emails` : "Nothing settled yet"}
            tone={s.delivered > 0 ? "success" : "default"}
          />
          <StatTile
            label="Bounced, complained or failed"
            value={n(s.problems)}
            note="Emails with at least one such recipient"
            tone={s.problems > 0 ? "error" : "default"}
          />
          <StatTile
            label="Still going out"
            value={n(s.inFlight + s.scheduled)}
            note={`${n(s.scheduled)} scheduled for later`}
          />
        </div>
        <p className="mt-2.5 text-[12px] leading-relaxed text-ink-tertiary">
          {overviewAnswer(s)} Live emails only, since midnight your time,{" "}
          {s.partial
            ? `counted from the latest ${OVERVIEW_SAMPLE}: there are more, so these are partial.`
            : "counted from the log."}{" "}
          Per-recipient bounces and spam complaints are on each email in{" "}
          <Link
            href={TRANSACTIONAL_ROUTES.LOGS}
            className="text-link hover:text-link-hover"
          >
            Logs
          </Link>
          .
        </p>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <section>{numbers}</section>
      <section className="flex flex-col gap-2.5">
        <h2 className="text-base font-semibold tracking-[-0.2px] text-foreground">
          Next steps
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          <NextStep
            href={API_KEYS_HREF}
            icon={Key01Icon}
            title="Create an API key"
            body="Use a send_only key on servers, CI and agents. A sk_test_ key runs every check and sends nothing."
          />
          {isShown(capabilities.templates) ? (
            <NextStep
              href={TRANSACTIONAL_ROUTES.TEMPLATES}
              icon={DocumentCodeIcon}
              title="Write a template"
              body="Keep the copy out of your code. Publish a version, then send by its alias with variables."
            />
          ) : null}
          {isShown(capabilities.otp) ? (
            <NextStep
              href={TRANSACTIONAL_ROUTES.OTP}
              icon={PasswordValidationIcon}
              title="Send sign-in codes"
              body="One call sends a code shaped for Gmail's Copy code card."
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}
