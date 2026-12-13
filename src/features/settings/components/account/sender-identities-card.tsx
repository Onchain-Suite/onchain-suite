"use client";

import Link from "next/link";

import { ListPager } from "@/components/common/list-pager";

import { SettingsCard } from "../settings-card";
import { SettingsLoadError } from "./form-parts/settings-load-error";
import { RosterAddButton } from "./roster-add-button";
import { RosterEmptyState } from "./roster-empty-state";
import { RosterSkeleton } from "./roster-skeleton";
import { SenderAddForm } from "./sender-add-form";
import { SenderIdentitiesList } from "./sender-identities-list";
import { channelSetupHref } from "@/channels";
import { useSenderAddForm } from "@/settings/hooks/use-sender-add-form";
import { useSenderIdentitiesList } from "@/settings/hooks/use-sender-identities-list";

export function SenderIdentitiesCard() {
  const { organizationId, isLoading, isError, retry, senders, pager } =
    useSenderIdentitiesList();
  const addForm = useSenderAddForm(organizationId);

  return (
    <SettingsCard
      replayBlock
      title="Sender addresses"
      description="From-addresses on your verified domains"
      action={
        !addForm.adding ? (
          <RosterAddButton
            label="Add sender"
            onClick={addForm.open}
            disabled={!organizationId}
          />
        ) : null
      }
    >
      {addForm.adding ? <SenderAddForm form={addForm} /> : null}

      {isLoading ? (
        <RosterSkeleton />
      ) : isError ? (
        <SettingsLoadError
          message="Couldn't load your sender addresses."
          onRetry={retry}
        />
      ) : senders.length === 0 && !addForm.adding ? (
        <RosterEmptyState title="No senders yet">
          Add a From-address on a verified domain to start sending. Domains are
          verified in{" "}
          <Link
            href={channelSetupHref("email")}
            className="font-medium text-foreground underline underline-offset-2"
          >
            Integrations → Channels → Email
          </Link>
          .
        </RosterEmptyState>
      ) : senders.length > 0 ? (
        <SenderIdentitiesList
          organizationId={organizationId}
          senders={pager.items}
        />
      ) : null}
      <ListPager pagination={pager} label="senders" />
    </SettingsCard>
  );
}

export default SenderIdentitiesCard;
