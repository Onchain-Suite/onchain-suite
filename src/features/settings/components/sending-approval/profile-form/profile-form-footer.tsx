"use client";

import { Button } from "@/components/ui/button";

interface ProfileFormFooterProps {
  canEdit: boolean;
  canSave: boolean;
  saving: boolean;
  /** A rejected workspace resubmits rather than submits. */
  rejected: boolean;
}

const ProfileFormFooter = ({
  canEdit,
  canSave,
  saving,
  rejected,
}: ProfileFormFooterProps) => {
  if (!canEdit) {
    return (
      <p className="text-sm text-muted-foreground">
        Only an owner or admin can change the sending profile.
      </p>
    );
  }

  return (
    <Button type="submit" disabled={!canSave || saving}>
      {saving ? "Saving…" : rejected ? "Submit again" : "Save and submit"}
    </Button>
  );
};

export default ProfileFormFooter;
