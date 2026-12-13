import { SenderIdentityRow } from "./sender-identity-row";
import type { SenderIdentity } from "@/settings/contracts";
import { useSenderRename } from "@/settings/hooks/use-sender-rename";
import { useSenderRowActions } from "@/settings/hooks/use-sender-row-actions";

interface SenderIdentitiesListProps {
  organizationId: string | null;
  /** The page of senders to show. */
  senders: SenderIdentity[];
}

export function SenderIdentitiesList({
  organizationId,
  senders,
}: SenderIdentitiesListProps) {
  const { renaming, controls } = useSenderRename(organizationId);
  const actions = useSenderRowActions(organizationId);
  return (
    <ul className="divide-y divide-border/50">
      {senders.map((sender) => (
        <SenderIdentityRow
          key={sender.id}
          sender={sender}
          renaming={renaming?.id === sender.id ? renaming : null}
          rename={controls}
          actions={actions}
        />
      ))}
    </ul>
  );
}
