"use client";

import {
  UNENGAGED_EXPLANATION,
  UnengagedConfirmDialog,
} from "@/components/common/unengaged-contacts";

import { Toggle } from "./step-panel/panel-ui";
import {
  useUnengagedSetting,
  type UseUnengagedSettingParams,
} from "@/automation/hooks/use-unengaged-setting";

export type UnengagedSettingProps = UseUnengagedSettingParams;

/**
 * "Include unengaged contacts" for an automation's email steps.
 *
 * Saved straight away through `PUT /automations/:id/settings/sunset` and
 * mirrored into the builder's `settings.sunset`, because the builder saves
 * the whole settings object: without the mirror, the next graph save would
 * write the settings it loaded and undo the switch. A new (unsaved)
 * automation has no id yet, so it only writes `settings.sunset` and the first
 * save carries it.
 */
export function UnengagedSetting(props: UnengagedSettingProps) {
  const { include, confirmOpen, setConfirmOpen, onToggle, onConfirm } =
    useUnengagedSetting(props);

  return (
    <div>
      <Toggle
        label="Include unengaged contacts"
        checked={include}
        onChange={onToggle}
      />
      <p className="abp-hint">{UNENGAGED_EXPLANATION}</p>
      {include ? (
        <p className="abp-warn">
          On: this automation emails unengaged contacts too.
        </p>
      ) : null}
      <UnengagedConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={onConfirm}
      />
    </div>
  );
}
