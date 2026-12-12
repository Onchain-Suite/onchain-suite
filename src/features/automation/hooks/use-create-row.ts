"use client";

import { type KeyboardEvent, useState } from "react";

import { nameToCreate } from "@/automation/utils/tag-selection";

export interface CreateRow {
  name: string;
  canCreate: boolean;
  setName: (name: string) => void;
  submit: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
}

/** The "type a name, Create" row: Enter or the button creates once, then clears. */
export function useCreateRow(
  pending: boolean,
  onCreate: (name: string) => void
): CreateRow {
  const [name, setName] = useState("");
  const toCreate = nameToCreate(name, pending);
  const submit = () => {
    if (toCreate === null) return;
    onCreate(toCreate);
    setName("");
  };
  return {
    name,
    canCreate: toCreate !== null,
    setName,
    submit,
    onKeyDown: (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      submit();
    },
  };
}
