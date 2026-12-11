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
      "Start empty, then add the charts you want, from the same data as the built-in dashboards.",
    confirmLabel: "Create dashboard",
  },
  rename: {
    title: "Rename dashboard",
    description: "Published links keep the name they were created with.",
    confirmLabel: "Rename",
  },
};

interface LimitCopy {
  title: string;
  body: string;
  help: string;
}

/**
 * The words of the custom dashboard limit dialog. How a workspace gets more
 * dashboards is not decided yet, so the dialog promises nothing about it.
 */
export function limitCopy(limit: number): LimitCopy {
  const noun = limit === 1 ? "dashboard" : "dashboards";
  return {
    title: "Custom dashboard limit reached",
    body: `Your plan includes ${limit} custom ${noun}, and ${limit === 1 ? "it is" : "they are all"} in use. The built-in dashboards are free and don't count.`,
    help: "Edit one you have, or delete one to make room for a new one.",
  };
}
