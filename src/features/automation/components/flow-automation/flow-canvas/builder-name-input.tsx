"use client";

import { nameWidthCh } from "@/automation/utils/builder-bar";

interface BuilderNameInputProps {
  name: string;
  onName: (name: string) => void;
  onNameCommit: () => void;
}

/** The loop's name, edited in place; Enter commits by blurring. */
export function BuilderNameInput({
  name,
  onName,
  onNameCommit,
}: BuilderNameInputProps) {
  return (
    <input
      className="ab-name"
      value={name}
      aria-label="Loop name"
      placeholder="Untitled Loop"
      title={name}
      style={{ width: `${nameWidthCh(name)}ch` }}
      onChange={(e) => onName(e.target.value)}
      onBlur={onNameCommit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}
