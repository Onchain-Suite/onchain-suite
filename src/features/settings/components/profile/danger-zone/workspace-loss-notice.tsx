import type { WorkspaceName } from "@/settings/utils/account-deletion";

interface WorkspaceLossNoticeProps {
  workspaces: WorkspaceName[];
}

/** Names every workspace the person loses access to; nothing when none. */
const WorkspaceLossNotice = ({ workspaces }: WorkspaceLossNoticeProps) => {
  if (workspaces.length === 0) return null;

  return (
    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
      <p className="font-medium text-foreground">
        You will lose access to{" "}
        {workspaces.length === 1
          ? "this workspace"
          : `all ${workspaces.length} of these workspaces`}
        :
      </p>
      <ul className="mt-1 list-disc pl-5 text-muted-foreground">
        {workspaces.map((workspace) => (
          <li key={workspace.id}>{workspace.name}</li>
        ))}
      </ul>
      <p className="mt-2 text-muted-foreground">
        Getting back in later needs each workspace&apos;s owner to invite you
        again.
      </p>
    </div>
  );
};

export default WorkspaceLossNotice;
