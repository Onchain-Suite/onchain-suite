import { useQuery } from "@tanstack/react-query";

import { useMyOrgRole } from "@/hooks/client/use-my-org-role";

import { useHoldoutMutations } from "./use-holdout-mutations";
import { useSeededDraft } from "./use-seeded-draft";
import { type HoldoutPolicy, holdoutQueries } from "@/settings/holdout.service";
import {
  draftFromPolicy,
  EMPTY_HOLDOUT_DRAFT,
  type HoldoutDraft,
  isDraftDirty,
  isValidPct,
} from "@/settings/utils/holdout-draft";
import { keepUnsavedEdits } from "@/settings/utils/keep-unsaved-edits";
import { canEditOrgSettings } from "@/settings/utils/org-role";

export interface HoldoutController {
  policy: HoldoutPolicy | undefined;
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
  canEdit: boolean;
  /** A save or a seed rotation is in flight. */
  busy: boolean;
  saving: boolean;
  rotating: boolean;
  draft: HoldoutDraft;
  setCampaignPct: (value: string) => void;
  setGlobalPct: (value: string) => void;
  setGlobalEnabled: (value: boolean) => void;
  campaignValid: boolean;
  globalValid: boolean;
  isDirty: boolean;
  save: () => void;
  rotate: () => void;
}

/**
 * Everything the holdout card needs: the saved policy, the editable draft
 * (a new policy updates only the fields the user has not edited), who may edit, and the actions.
 */
export function useHoldoutPolicy(): HoldoutController {
  const { role } = useMyOrgRole();
  const canEdit = canEditOrgSettings(role);

  const policyQuery = useQuery({ ...holdoutQueries.settings() });
  const policy = policyQuery.data;
  const { draft, setDraft } = useSeededDraft(
    policy,
    draftFromPolicy,
    EMPTY_HOLDOUT_DRAFT,
    keepUnsavedEdits
  );
  const mutations = useHoldoutMutations();

  return {
    policy,
    isPending: policyQuery.isPending,
    isError: policyQuery.isError,
    refetch: () => policyQuery.refetch(),
    canEdit,
    busy: mutations.saving || mutations.rotating,
    saving: mutations.saving,
    rotating: mutations.rotating,
    draft,
    setCampaignPct: (campaignPct) => setDraft((d) => ({ ...d, campaignPct })),
    setGlobalPct: (globalPct) => setDraft((d) => ({ ...d, globalPct })),
    setGlobalEnabled: (globalEnabled) =>
      setDraft((d) => ({ ...d, globalEnabled })),
    campaignValid: isValidPct(draft.campaignPct),
    // A hidden global field (control switched off) cannot block Save.
    globalValid: !draft.globalEnabled || isValidPct(draft.globalPct),
    isDirty: isDraftDirty(policy, draft),
    save: () => mutations.save(draft),
    rotate: mutations.rotate,
  };
}
