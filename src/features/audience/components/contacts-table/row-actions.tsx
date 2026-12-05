"use client";

import {
  Copy01Icon,
  MoreHorizontalIcon,
  ViewIcon,
} from "@hugeicons/core-free-icons";
import { type Row, Subscribe } from "@tanstack/react-table";
import { createContext, memo, useContext } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { ContactRow } from "../../utils/contact-row";
import { Icon } from "@/shared/components/common/hugeicon";
import type { DataGridFeatures } from "@/shared/components/reui/data-grid/data-grid";

/**
 * What a row can do, supplied once by the grid through context so the column
 * definitions never rebuild when the copied-wallet flash or a handler changes.
 */
export interface ContactRowActions {
  open: (id: string) => void;
  copyWallet: (row: ContactRow) => void;
  /** The row whose wallet was just copied, for the tick. */
  copiedId: string | null;
}

const ContactRowActionsContext = createContext<ContactRowActions | null>(null);

export const ContactRowActionsProvider = ContactRowActionsContext.Provider;

export function useContactRowActions(): ContactRowActions {
  const actions = useContext(ContactRowActionsContext);
  if (!actions) {
    throw new Error(
      "Contact cells must render inside ContactRowActionsProvider"
    );
  }
  return actions;
}

/**
 * The row checkbox, named after the contact so a screen reader hears which
 * row it ticks. Subscribed to the selection atom like ReUI's own select cell.
 */
export function RowSelectCell({
  row,
}: {
  row: Row<DataGridFeatures, ContactRow>;
}) {
  return (
    <Subscribe source={row.table.atoms.rowSelection}>
      {() => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          onClick={(event) => event.stopPropagation()}
          aria-label={`Select ${row.original.displayName}`}
          className="align-[inherit]"
        />
      )}
    </Subscribe>
  );
}

/** The row menu: open the contact, copy its wallet. */
export const ActionsCell = memo(function ActionsCell({
  row,
}: {
  row: ContactRow;
}) {
  const { open, copyWallet } = useContactRowActions();

  return (
    <div className="flex justify-center">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className="size-7"
            aria-label={`Actions for ${row.displayName}`}
            onClick={(event) => event.stopPropagation()}
          >
            <Icon icon={MoreHorizontalIcon} className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="bottom"
          align="end"
          onClick={(event) => event.stopPropagation()}
        >
          <DropdownMenuItem onSelect={() => open(row.id)}>
            <Icon icon={ViewIcon} className="size-4" />
            Open contact
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={!row.walletFull}
            onSelect={() => copyWallet(row)}
          >
            <Icon icon={Copy01Icon} className="size-4" />
            Copy wallet address
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
});
