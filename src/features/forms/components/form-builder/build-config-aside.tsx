import { cn } from "@/lib/utils";

import { FieldsPanel } from "./fields-panel";
import { SettingsPanel } from "./settings-panel";
import { TimingPanel } from "./timing-panel";
import { BUILD_TABS } from "@/forms/constants/form-builder";
import type { FormTiming } from "@/forms/forms.service";
import type { FormBuilderDraft } from "@/forms/hooks/use-form-builder-draft";
import type {
  BuildTab,
  MobilePane,
  NamedOption,
} from "@/forms/types/form-builder";

interface BuildConfigAsideProps {
  draft: FormBuilderDraft;
  lists: NamedOption[];
  automations: NamedOption[];
  buildTab: BuildTab;
  mobilePane: MobilePane;
  onBuildTab: (tab: BuildTab) => void;
  onTiming: (timing: FormTiming) => void;
}

export function BuildConfigAside({
  draft,
  lists,
  automations,
  buildTab,
  mobilePane,
  onBuildTab,
  onTiming,
}: BuildConfigAsideProps) {
  return (
    <aside
      className={cn(
        "w-full shrink-0 flex-col border-border lg:flex lg:w-80 lg:border-r",
        mobilePane === "edit" ? "flex" : "hidden"
      )}
    >
      <div className="flex gap-4 border-b border-border px-4">
        {BUILD_TABS.map((tt) => (
          <button
            key={tt}
            type="button"
            onClick={() => onBuildTab(tt)}
            className={cn(
              "-mb-px border-b-2 py-3 text-sm font-medium capitalize transition-colors",
              buildTab === tt
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tt}
          </button>
        ))}
      </div>

      <div className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto p-4">
        {buildTab === "fields" ? (
          <FieldsPanel
            captureType={draft.meta.type}
            fields={draft.fields}
            selectedField={draft.selectedField}
            onAdd={draft.addField}
            onPatch={draft.patchField}
            onRemove={draft.removeField}
          />
        ) : null}

        {buildTab === "display" ? (
          <TimingPanel meta={draft.meta} onTiming={onTiming} />
        ) : null}

        {buildTab === "settings" ? (
          <SettingsPanel
            name={draft.name}
            tag={draft.tag}
            origins={draft.origins}
            listId={draft.listId}
            lists={lists}
            automations={automations}
            display={draft.display}
            meta={draft.meta}
            fields={draft.fields}
            onName={draft.setName}
            onTag={draft.setTag}
            onOrigins={draft.setOrigins}
            onListId={draft.setListId}
            onDisplay={draft.setDisplay}
            onMeta={draft.setMeta}
          />
        ) : null}
      </div>
    </aside>
  );
}
