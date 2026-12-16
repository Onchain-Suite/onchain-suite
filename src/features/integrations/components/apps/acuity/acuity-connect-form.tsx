"use client";

import { type FormEvent, useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useAcuityMutations } from "@/integrations/hooks/use-acuity";
import {
  acuityErrorText,
  checkAcuityCredentials,
} from "@/integrations/utils/acuity";

export interface AcuityConnectFormProps {
  orgId: string | null;
  /** Prefill the User ID when reconnecting the same account. */
  initialUserId?: string;
  /** "Reconnect" wording, for a new key or a webhook repair. */
  reconnect?: boolean;
  /** After a successful connect. */
  onDone?: () => void;
  onCancel?: () => void;
}

/**
 * Connect Acuity with its User ID and API key. The key is a password field,
 * sent once and cleared after a successful connect; no message ever repeats
 * it. Acuity checks the pair and we register two webhooks before anything
 * is saved.
 */
export function AcuityConnectForm({
  orgId,
  initialUserId = "",
  reconnect = false,
  onDone,
  onCancel,
}: AcuityConnectFormProps) {
  const { connect } = useAcuityMutations(orgId);
  const [userId, setUserId] = useState(initialUserId);
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ids = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const checked = checkAcuityCredentials(userId, apiKey);
    if ("error" in checked) {
      setError(checked.error);
      return;
    }
    setError(null);
    connect.mutate(checked.body, {
      onSuccess: () => {
        setApiKey("");
        toast.success(reconnect ? "Acuity reconnected" : "Acuity connected");
        onDone?.();
      },
      onError: (err) => setError(acuityErrorText(err)),
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <p className="text-xs text-muted-foreground">
        In Acuity: Integrations &gt; API &gt; View credentials. Acuity&apos;s
        API needs its Premium plan, and the account owner&apos;s key.
      </p>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${ids}-user`}>User ID</Label>
        <Input
          id={`${ids}-user`}
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          placeholder="12345678"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${ids}-key`}>API key</Label>
        <Input
          id={`${ids}-key`}
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          autoComplete="new-password"
          spellCheck={false}
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="submit"
          size="sm"
          disabled={connect.isPending || !userId.trim() || !apiKey.trim()}
        >
          {connect.isPending
            ? "Checking with Acuity…"
            : reconnect
              ? "Reconnect Acuity"
              : "Connect Acuity"}
        </Button>
        {onCancel ? (
          <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
