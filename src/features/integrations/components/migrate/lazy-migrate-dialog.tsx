"use client";

import dynamic from "next/dynamic";

import type { MigrateDialogProps } from "./migrate-dialog";
import { useOpenedOnce } from "@/integrations/hooks/use-opened-once";

// The dialog carries every connect form and the setup wizard: loaded when a
// tool is first opened, not with the list, then kept so closing animates.
const MigrateDialog = dynamic(() =>
  import("./migrate-dialog").then((m) => m.MigrateDialog)
);

/** The Migrate dialog, fetched and mounted on first open. */
export function LazyMigrateDialog(props: MigrateDialogProps) {
  const mounted = useOpenedOnce(props.migration);
  return mounted ? <MigrateDialog {...props} /> : null;
}
