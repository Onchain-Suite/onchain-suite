"use client";

import { useCallback, useState } from "react";

interface NamedTargetState {
  open: boolean;
  id: string | null;
  title: string;
}

const CLOSED_TARGET: NamedTargetState = { open: false, id: null, title: "" };

interface TemplateTarget {
  id: string;
  title: string;
}

/** Open/target state for the create, rename and delete dialogs. */
export function useTemplateSelectorDialogs() {
  const [create, setCreate] = useState({ open: false, initialName: "" });
  const [rename, setRename] = useState<NamedTargetState>(CLOSED_TARGET);
  const [remove, setRemove] = useState<NamedTargetState>(CLOSED_TARGET);

  const openCreate = useCallback(
    (initialName: string) => setCreate({ open: true, initialName }),
    []
  );
  const setCreateOpen = useCallback(
    (open: boolean) => setCreate((s) => ({ ...s, open })),
    []
  );

  const openRename = useCallback(
    (t: TemplateTarget) => setRename({ open: true, ...t }),
    []
  );
  const setRenameOpen = useCallback(
    (open: boolean) => setRename((s) => ({ ...s, open })),
    []
  );
  const finishRename = useCallback(
    () => setRename((s) => ({ ...s, open: false, id: null })),
    []
  );

  const openDelete = useCallback(
    (t: TemplateTarget) => setRemove({ open: true, ...t }),
    []
  );
  const setDeleteOpen = useCallback(
    (open: boolean) => setRemove((s) => ({ ...s, open })),
    []
  );
  const finishDelete = useCallback(
    () => setRemove((s) => ({ ...s, open: false, id: null })),
    []
  );

  return {
    create,
    rename,
    remove,
    openCreate,
    setCreateOpen,
    openRename,
    setRenameOpen,
    finishRename,
    openDelete,
    setDeleteOpen,
    finishDelete,
  };
}
