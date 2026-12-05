import { useMemo } from "react";

import { cn } from "@/lib/utils";

import { FormPreviewStage } from "../form-preview-stage";
import { FormStepTabs } from "../form-step-tabs";
import { MAX_STEPS } from "@/forms/constants/form-builder";
import { FORM_STYLES, submitLabelForType } from "@/forms/forms.catalog";
import type { FormBuilderDraft } from "@/forms/hooks/use-form-builder-draft";
import type { MobilePane, PreviewDevice } from "@/forms/types/form-builder";

interface BuildPreviewPaneProps {
  draft: FormBuilderDraft;
  publicToken: string;
  publicUrl: string;
  device: PreviewDevice;
  mobilePane: MobilePane;
  onDevice: (device: PreviewDevice) => void;
  onEditStyle: () => void;
  onSelectField: (key: string) => void;
}

export function BuildPreviewPane({
  draft,
  publicToken,
  publicUrl,
  device,
  mobilePane,
  onDevice,
  onEditStyle,
  onSelectField,
}: BuildPreviewPaneProps) {
  const { meta, selectedKey, moveField, removeField } = draft;
  const editing = useMemo(
    () => ({
      selectedKey,
      onSelect: onSelectField,
      onMove: moveField,
      onRemove: removeField,
    }),
    [selectedKey, onSelectField, moveField, removeField]
  );
  return (
    <div
      className={cn(
        "scrollbar-sleek min-h-0 flex-1 overflow-y-auto bg-muted/30 p-4 sm:p-6 lg:block",
        mobilePane === "preview" ? "block" : "hidden"
      )}
    >
      <div className="mb-4 flex justify-center">
        <FormStepTabs
          count={draft.totalSteps}
          current={draft.curStep}
          onSelect={draft.setCurrentStep}
          onAdd={draft.addStep}
          onRemove={draft.deleteStep}
          max={MAX_STEPS}
        />
      </div>
      <FormPreviewStage
        name={draft.name}
        fields={draft.stepFields}
        display={draft.display}
        appearance={meta.appearance}
        submitLabel={submitLabelForType(meta.type)}
        zkEnabled={meta.type === "identity"}
        style={meta.style}
        surface={meta.surface}
        device={device}
        onDevice={onDevice}
        onEditStyle={onEditStyle}
        editing={editing}
        hostedUrl={publicUrl.replace(/^https?:\/\//, "")}
      />
      <p className="mx-auto mt-4 max-w-md text-center text-xs text-muted-foreground">
        {meta.surface === "hosted" ? (
          <>
            Live preview of the hosted page at{" "}
            <span className="font-mono">/f/{publicToken}</span>
          </>
        ) : (
          <>
            Live preview of the{" "}
            {FORM_STYLES.find((s) => s.id === meta.style)?.name.toLowerCase()}{" "}
            widget
          </>
        )}
      </p>
    </div>
  );
}
