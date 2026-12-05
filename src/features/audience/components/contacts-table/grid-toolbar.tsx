"use client";

import {
  DragDropVerticalIcon,
  LayoutTable01Icon,
  RotateLeft01Icon,
  Settings02Icon,
} from "@hugeicons/core-free-icons";
import type { Table } from "@tanstack/react-table";
import { useId } from "react";

import { Icon } from "@/components/common";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridColumnVisibility } from "@/components/reui/data-grid/data-grid-column-visibility";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import type { ContactRow } from "@/audience/utils/contact-row";
import type {
  ContactsGridSettings,
  GridDensity,
} from "@/audience/utils/contacts-grid-layout";

interface SwitchRowProps {
  id: string;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

function SwitchRow({ id, label, checked, onCheckedChange }: SwitchRowProps) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-3">
      <Label htmlFor={id} className="text-sm font-normal">
        {label}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

interface SettingsMenuProps {
  settings: ContactsGridSettings;
  onChange: (patch: Partial<ContactsGridSettings>) => void;
  onReset: () => void;
  isDefault: boolean;
}

function SettingsMenu({
  settings,
  onChange,
  onReset,
  isDefault,
}: SettingsMenuProps) {
  const id = useId();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" aria-label="Settings">
          <Icon icon={Settings02Icon} className="size-4" />
          <span className="max-sm:sr-only">Settings</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <div className="flex flex-col gap-1 px-3.5 py-3">
          <p className="text-xs font-medium text-muted-foreground">
            Appearance
          </p>
          <div className="flex min-h-9 items-center justify-between gap-3">
            <Label htmlFor={`${id}-density`} className="text-sm font-normal">
              Density
            </Label>
            <Select
              value={settings.density}
              onValueChange={(value) =>
                onChange({ density: value as GridDensity })
              }
            >
              <SelectTrigger id={`${id}-density`} size="sm" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end" position="popper">
                <SelectItem value="compact">Compact</SelectItem>
                <SelectItem value="comfortable">Comfortable</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <SwitchRow
            id={`${id}-lines`}
            label="Column lines"
            checked={settings.columnLines}
            onCheckedChange={(columnLines) => onChange({ columnLines })}
          />
          <SwitchRow
            id={`${id}-stripes`}
            label="Row stripes"
            checked={settings.rowStripes}
            onCheckedChange={(rowStripes) => onChange({ rowStripes })}
          />
        </div>
        <div className="border-t border-border px-3.5 py-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            disabled={isDefault}
            onClick={onReset}
          >
            <Icon icon={RotateLeft01Icon} className="size-4" />
            Reset layout
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Column order, hidden columns and density are saved in this browser.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export interface GridToolbarProps {
  table: Table<DataGridFeatures, ContactRow>;
  settings: ContactsGridSettings;
  onSettingsChange: (patch: Partial<ContactsGridSettings>) => void;
  onReset: () => void;
  isDefault: boolean;
}

/**
 * The bar above the grid when nothing is selected: how to reorder, which
 * columns show, and the appearance settings.
 */
export function GridToolbar({
  table,
  settings,
  onSettingsChange,
  onReset,
  isDefault,
}: GridToolbarProps) {
  return (
    <div className="flex min-h-13 flex-wrap items-center gap-2 px-(--frame-panel-header-px) py-(--frame-panel-header-py)">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon icon={DragDropVerticalIcon} className="size-3.5" />
        Drag a column by its grip to reorder
      </p>
      <div className="ms-auto flex shrink-0 items-center gap-2">
        <DataGridColumnVisibility
          table={table}
          trigger={
            <Button type="button" variant="outline" size="sm">
              <Icon icon={LayoutTable01Icon} className="size-4" />
              <span className="max-sm:sr-only">Columns</span>
            </Button>
          }
        />
        <SettingsMenu
          settings={settings}
          onChange={onSettingsChange}
          onReset={onReset}
          isDefault={isDefault}
        />
      </div>
    </div>
  );
}
