"use client";

import type { ReactNode } from "react";

import {
  ConnectionForm,
  type ConnectionFormProps,
} from "../connect/connection-form";
import { BringOverSelect } from "./bring-over-select";
import { useBringOver } from "@/integrations/hooks/use-bring-over";

export interface MigrateConnectFormProps extends ConnectionFormProps {
  /** The tool's catalog name. */
  name: string;
  /** Fine print between the picker and how to connect. */
  note?: ReactNode;
}

/**
 * A migration before it connects: what to bring across, then how to connect
 * (the OAuth hand-off, or the key and where to find it). The picks wait in
 * the tab until the setup wizard opens after connecting.
 */
export function MigrateConnectForm({
  name,
  note,
  ...form
}: MigrateConnectFormProps) {
  const { spec, picks, setPicks } = useBringOver(form.def.id);
  return (
    <div className="space-y-5">
      {spec ? (
        <BringOverSelect
          name={name}
          spec={spec}
          picks={picks}
          onChange={setPicks}
        />
      ) : null}
      {note}
      <ConnectionForm {...form} />
    </div>
  );
}
