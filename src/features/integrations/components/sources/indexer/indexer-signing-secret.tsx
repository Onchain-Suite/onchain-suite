"use client";

import type { UseMutationResult } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { IndexerStreamEndpoint } from "@/integrations/contracts";
import type { SaveIndexerSecretVars } from "@/integrations/hooks/use-indexer-endpoints";
import { INDEXER_PROVIDER_COPY } from "@/integrations/utils/indexer-streams";

export type SaveSecretMutation = UseMutationResult<
  IndexerStreamEndpoint,
  Error,
  SaveIndexerSecretVars
>;

export interface IndexerSigningSecretProps {
  endpoint: IndexerStreamEndpoint;
  save: SaveSecretMutation;
}

/**
 * Optional: the provider's signing secret, so each delivery's signature is
 * checked on top of the URL token. Never shown again once saved; it can be
 * replaced or cleared.
 */
export function IndexerSigningSecret({
  endpoint,
  save,
}: IndexerSigningSecretProps) {
  const { provider } = endpoint;
  const { label, secretLabel } = INDEXER_PROVIDER_COPY[provider];
  const inputId = useId();
  const [value, setValue] = useState("");
  const [replacing, setReplacing] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const secret = value.trim();
    if (!secret) return;
    save.mutate(
      { provider, secret },
      {
        onSuccess: () => {
          setValue("");
          setReplacing(false);
          toast.success(`${label} ${secretLabel.toLowerCase()} saved`);
        },
      }
    );
  };

  const clear = () =>
    save.mutate(
      { provider, secret: null },
      {
        onSuccess: () => toast.success(`${label} signature check turned off`),
        onError: (e) => toast.error(e.message),
      }
    );

  if (endpoint.hasSigningSecret && !replacing) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex-1 text-sm text-foreground">Signature checked</p>
        <Button size="sm" variant="outline" onClick={() => setReplacing(true)}>
          Replace
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="text-muted-foreground"
          disabled={save.isPending}
          onClick={clear}
        >
          Clear
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5">
      <Label htmlFor={inputId} className="text-sm font-normal">
        {secretLabel} (optional)
      </Label>
      <p className="text-xs text-muted-foreground">
        Paste the {secretLabel.toLowerCase()} {label} shows for this webhook and
        we check every delivery&apos;s signature.
      </p>
      <div className="flex flex-wrap gap-2">
        <Input
          id={inputId}
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-w-0 flex-1"
        />
        <Button
          type="submit"
          size="sm"
          disabled={save.isPending || !value.trim()}
        >
          {save.isPending ? "Saving…" : "Save"}
        </Button>
        {replacing ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setReplacing(false)}
          >
            Cancel
          </Button>
        ) : null}
      </div>
      {save.error ? (
        <p className="text-xs text-destructive" role="alert">
          {save.error.message}
        </p>
      ) : null}
    </form>
  );
}
