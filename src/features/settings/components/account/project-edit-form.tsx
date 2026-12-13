import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

import { ProjectTextField } from "./project-text-field";
import type { ProjectEditor } from "@/settings/hooks/use-project-editor";

interface ProjectEditFormProps {
  editor: ProjectEditor;
  /** The chain picker, between the address field and the buttons. */
  children: ReactNode;
}

export function ProjectEditForm({ editor, children }: ProjectEditFormProps) {
  const { form } = editor;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <ProjectTextField
          id="project-name"
          label="Project / protocol name"
          value={form.name}
          onChange={(v) => editor.setField("name", v)}
        />
        <ProjectTextField
          id="project-ticker"
          label="Token ticker"
          value={form.tokenTicker}
          onChange={(v) => editor.setField("tokenTicker", v)}
        />
        <ProjectTextField
          id="project-email"
          label="Billing email"
          type="email"
          value={form.email}
          onChange={(v) => editor.setField("email", v)}
        />
      </div>
      <ProjectTextField
        id="project-address"
        label="Billing address"
        value={form.address}
        onChange={(v) => editor.setField("address", v)}
      />
      {children}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={editor.cancel}>
          Cancel
        </Button>
        <Button size="sm" onClick={editor.save} disabled={editor.isPending}>
          {editor.isPending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </div>
  );
}
