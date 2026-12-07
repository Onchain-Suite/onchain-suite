interface NameDialogCopy {
  title: string;
  description: string;
  confirmLabel: string;
}

/** The name dialog's words, for a new dashboard or a rename. */
export const NAME_DIALOG_COPY: Record<"new" | "rename", NameDialogCopy> = {
  new: {
    title: "New dashboard",
    description:
      "Start empty, then add charts from the same measures as the built-in tabs.",
    confirmLabel: "Create dashboard",
  },
  rename: {
    title: "Rename dashboard",
    description: "Published links keep the name they were created with.",
    confirmLabel: "Rename",
  },
};
