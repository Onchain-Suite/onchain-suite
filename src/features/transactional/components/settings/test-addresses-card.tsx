"use client";

import { useQuery } from "@tanstack/react-query";

import { CopyButton } from "@/components/common/copy-button";
import { Skeleton } from "@/components/ui/skeleton";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import type { SimulatorAddresses } from "@/transactional/contracts";
import { settingsQueries } from "@/transactional/settings.queries";

const CARD = "rounded-xl border border-line-subtle bg-card p-4 sm:p-5";

const OUTCOMES: { key: keyof SimulatorAddresses; label: string }[] = [
  { key: "delivered", label: "Delivered" },
  { key: "bounced", label: "Hard bounce" },
  { key: "complained", label: "Spam complaint" },
  { key: "suppressed", label: "Already suppressed" },
];

function AddressList({ addresses }: { addresses: SimulatorAddresses }) {
  return (
    <dl className="mt-3 grid grid-cols-[130px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-[12.5px]">
      {OUTCOMES.map((o) => (
        <div key={o.key} className="contents">
          <dt className="text-ink-tertiary">{o.label}</dt>
          <dd className="truncate font-mono text-foreground">
            {addresses[o.key]}
          </dd>
          <dd>
            <CopyButton value={addresses[o.key]} label={`Copy ${o.label}`} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Test addresses (draft T6): send here to act out an outcome. */
export function TestAddressesCard() {
  const { organizationId } = useAccountOrg();
  const query = useQuery(settingsQueries.simulator(organizationId, true));

  return (
    <section className={CARD} aria-labelledby="tx-sim-title">
      <h2 id="tx-sim-title" className="text-sm font-semibold text-foreground">
        Test addresses
      </h2>
      <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-tertiary">
        Send to one of these, with a test or live key, to see that outcome in
        the log and your webhooks. Nobody receives anything, and they never
        count against your limits or suppress a real address.
      </p>
      {query.isPending ? (
        <Skeleton className="mt-3 h-20 w-full rounded-lg" aria-hidden="true" />
      ) : query.data ? (
        <AddressList addresses={query.data} />
      ) : (
        <p className="mt-3 text-[12.5px] text-ink-tertiary">
          Couldn&apos;t load the test addresses.
        </p>
      )}
    </section>
  );
}
