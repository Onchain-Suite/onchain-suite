"use client";

import type { PasskeyRecord } from "@/lib/passkey";

import PasskeyRow from "./passkey-row";

interface PasskeyListProps {
  passkeys: PasskeyRecord[];
  renamingId: string | null;
  deletingId: string | null;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}

const PasskeyList = ({
  passkeys,
  renamingId,
  deletingId,
  onRename,
  onDelete,
}: PasskeyListProps) => (
  <div className="space-y-2">
    {passkeys.map((passkey) => (
      <PasskeyRow
        key={passkey.id}
        passkey={passkey}
        onRename={onRename}
        onDelete={onDelete}
        renaming={renamingId === passkey.id}
        deleting={deletingId === passkey.id}
      />
    ))}
  </div>
);

export default PasskeyList;
