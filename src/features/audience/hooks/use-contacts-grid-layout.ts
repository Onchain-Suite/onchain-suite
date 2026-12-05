"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  CONTACTS_GRID_STORAGE_KEY,
  type ContactsGridSettings,
  DEFAULT_GRID_SETTINGS,
  hiddenOf,
  moveColumn,
  parseLayout,
  reconcileOrder,
  visibilityOf,
} from "../utils/contacts-grid-layout";

function readSaved() {
  try {
    return parseLayout(window.localStorage.getItem(CONTACTS_GRID_STORAGE_KEY));
  } catch {
    return null;
  }
}

/**
 * The viewer's contacts-grid layout, remembered in this browser: column
 * order (drag and drop), hidden columns and appearance. `columnIds` is every
 * column in definition order; contact fields come and go, so the saved order
 * is reconciled against it on every render rather than trusted.
 *
 * The saved value loads after mount, so the server render and the first
 * client render agree; storage that throws (private mode) is ignored.
 */
export function useContactsGridLayout(columnIds: string[]) {
  const [savedOrder, setSavedOrder] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [settings, setSettings] = useState<ContactsGridSettings>(
    DEFAULT_GRID_SETTINGS
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = readSaved();
    if (saved) {
      setSavedOrder(saved.order);
      setHidden(saved.hidden);
      setSettings(saved.settings);
    }
    setLoaded(true);
  }, []);

  const columnOrder = useMemo(
    () => reconcileOrder(savedOrder, columnIds),
    [savedOrder, columnIds]
  );
  const columnVisibility = useMemo(() => visibilityOf(hidden), [hidden]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(
        CONTACTS_GRID_STORAGE_KEY,
        JSON.stringify({ order: columnOrder, hidden, settings })
      );
    } catch {
      // Storage full or blocked: the layout still works for this visit.
    }
  }, [loaded, columnOrder, hidden, settings]);

  const moveColumnTo = useCallback(
    (activeId: string, overId: string) =>
      setSavedOrder(moveColumn(columnOrder, activeId, overId)),
    [columnOrder]
  );

  const setColumnVisibility = useCallback(
    (
      next:
        | Record<string, boolean>
        | ((prev: Record<string, boolean>) => Record<string, boolean>)
    ) =>
      setHidden((prev) =>
        hiddenOf(typeof next === "function" ? next(visibilityOf(prev)) : next)
      ),
    []
  );

  const updateSettings = useCallback(
    (patch: Partial<ContactsGridSettings>) =>
      setSettings((prev) => ({ ...prev, ...patch })),
    []
  );

  const reset = useCallback(() => {
    setSavedOrder([]);
    setHidden([]);
    setSettings(DEFAULT_GRID_SETTINGS);
  }, []);

  return {
    columnOrder,
    setColumnOrder: setSavedOrder,
    moveColumn: moveColumnTo,
    columnVisibility,
    setColumnVisibility,
    settings,
    updateSettings,
    reset,
    /** Nothing to reset: definition order, every column shown, default look. */
    isDefault:
      columnOrder.join("|") === columnIds.join("|") &&
      hidden.length === 0 &&
      settings.density === DEFAULT_GRID_SETTINGS.density &&
      settings.columnLines === DEFAULT_GRID_SETTINGS.columnLines &&
      settings.rowStripes === DEFAULT_GRID_SETTINGS.rowStripes,
  };
}
