import { memo } from "react";

import { TabsContent } from "@/components/ui/tabs";

import { ProtocolTemplatesList } from "@/automation/components/protocol-templates-list";
import { TemplatesList } from "@/automation/components/templates-list";
import type { ProtocolTemplate } from "@/automation/data/protocol-templates";
import type { Template } from "@/automation/types";

interface TemplatesTabPanelProps {
  templates: Template[];
  applyingProtocolId: string | null;
  onApplyProtocol: (template: ProtocolTemplate) => void;
  onApplySaved: (template: Template) => void;
}

export const TemplatesTabPanel = memo(function TemplatesTabPanel({
  templates,
  applyingProtocolId,
  onApplyProtocol,
  onApplySaved,
}: TemplatesTabPanelProps) {
  return (
    <TabsContent value="templates" className="space-y-8">
      <ProtocolTemplatesList
        onApply={onApplyProtocol}
        applyingId={applyingProtocolId}
      />
      {templates.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Saved templates
          </h2>
          <TemplatesList templates={templates} onApply={onApplySaved} />
        </div>
      ) : null}
    </TabsContent>
  );
});
