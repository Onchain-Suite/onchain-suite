import { memo, useState } from "react";

import { NewListForm } from "@/audience/components/lists/new-list-form";

interface NewListInlineProps {
  pending: boolean;
  onCreate: (name: string) => void;
  onClose: () => void;
}

/** Inline "New list" form (no modal). The name draft lives here, so typing never re-renders the page. */
export const NewListInline = memo(function NewListInline({
  pending,
  onCreate,
  onClose,
}: NewListInlineProps) {
  const [name, setName] = useState("");
  return (
    <NewListForm
      name={name}
      onNameChange={setName}
      pending={pending}
      onCancel={onClose}
      onCreate={onCreate}
      onRuleListCreated={onClose}
    />
  );
});
