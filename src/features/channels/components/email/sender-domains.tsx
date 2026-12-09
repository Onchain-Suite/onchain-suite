"use client";

import { Alert02Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { toast } from "sonner";

import { Icon } from "@/components/common";
import { ListPager } from "@/components/common/list-pager";
import { Alert, AlertAction, AlertDescription } from "@/components/reui/alert";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import { usePagination } from "@/hooks/client/use-pagination";
import { useOrgSwitcherContextOptional } from "@/layout/components/org-switcher-context";

import { SenderDomainPanel } from "./sender-domain-panel";
import { useSenderDomains } from "@/channels/hooks/use-sender-domains";
import { cleanDomain, isDomain } from "@/channels/utils/dns-view";
import { senderIdentitiesKeys, senderIdentitiesService } from "@/settings";

const DOMAINS_PER_PAGE = 5;

interface AddDomainFormProps {
  organizationId: string | null;
  defaultDomain: string;
  onAdded?: () => void;
}

function AddDomainForm({
  organizationId,
  defaultDomain,
  onAdded,
}: AddDomainFormProps) {
  const inputId = useId();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(() => cleanDomain(defaultDomain));
  const domain = cleanDomain(draft);
  const valid = isDomain(domain);

  const create = useMutation({
    mutationFn: () =>
      senderIdentitiesService.createDomain(domain, organizationId ?? undefined),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: senderIdentitiesKeys.all,
      });
      setDraft("");
      toast.success("Records generated. Add them at your DNS provider.");
      onAdded?.();
    },
    onError: (error: unknown) =>
      toast.error(
        error instanceof Error ? error.message : "Couldn't add the domain"
      ),
  });

  return (
    <form
      className="flex max-w-xl flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && !create.isPending) create.mutate();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-foreground"
        >
          Sending domain
        </label>
        <Input
          id={inputId}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="mail.acme.com"
          className="font-mono"
          autoComplete="off"
          spellCheck={false}
          aria-describedby={`${inputId}-help`}
        />
        <p id={`${inputId}-help`} className="text-xs text-muted-foreground">
          {draft.trim() && !valid
            ? "Enter a domain like mail.acme.com."
            : "Use a subdomain you control. Sending from it keeps your main domain's reputation separate."}
        </p>
      </div>
      <div>
        <Button
          type="submit"
          disabled={!valid || create.isPending || !organizationId}
        >
          {create.isPending ? "Generating…" : "Generate DNS records"}
        </Button>
      </div>
    </form>
  );
}

/**
 * The email channel's setup: the workspace's sending domains, and the form
 * that adds one. Shared by Integrations -> Channels -> Email and by the
 * sending-domain step of onboarding, so the two always agree.
 *
 * This used to be a card in Settings -> Account. Verifying a domain is part of
 * turning a channel on, the same job on the same day as connecting a source,
 * so it lives with the channels now.
 */
export function SenderDomains({
  defaultDomain = "",
}: {
  /** Seeds the form (onboarding suggests one from the project's website). */
  defaultDomain?: string;
}) {
  const { organizationId, query, domains } = useSenderDomains();
  const activeOrg = useOrgSwitcherContextOptional()?.activeOrg;
  const orgName = activeOrg?.name ?? activeOrg?.slug;
  const pager = usePagination(domains ?? [], DOMAINS_PER_PAGE);
  const [adding, setAdding] = useState(false);

  if (query.isLoading) {
    return (
      <Frame spacing="default" aria-busy="true">
        <FramePanel className="flex flex-col gap-4">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="h-1.5 w-full rounded-full" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </FramePanel>
      </Frame>
    );
  }

  if (query.isError) {
    return (
      <Alert variant="destructive">
        <Icon icon={Alert02Icon} />
        <AlertDescription>
          Couldn&apos;t load your sending domains.
        </AlertDescription>
        <AlertAction>
          <Button variant="outline" size="sm" onClick={() => query.refetch()}>
            Retry
          </Button>
        </AlertAction>
      </Alert>
    );
  }

  if (!domains || domains.length === 0) {
    return (
      <Frame spacing="default">
        <FramePanel>
          <AddDomainForm
            organizationId={organizationId}
            defaultDomain={defaultDomain}
          />
        </FramePanel>
      </Frame>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {pager.items.map((domain) => (
        <SenderDomainPanel
          key={domain.id}
          domain={domain}
          organizationId={organizationId}
          orgName={orgName}
        />
      ))}
      <ListPager pagination={pager} label="domains" />

      {adding ? (
        <Frame spacing="default">
          <FramePanel>
            <AddDomainForm
              organizationId={organizationId}
              defaultDomain=""
              onAdded={() => setAdding(false)}
            />
          </FramePanel>
        </Frame>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setAdding(true)}
        >
          <Icon icon={PlusSignIcon} />
          Add another domain
        </Button>
      )}
    </div>
  );
}

export default SenderDomains;
