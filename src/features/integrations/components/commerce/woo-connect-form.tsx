"use client";

import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { WooKeysForm } from "./woo-keys-form";
import { commerceService } from "@/integrations/commerce.service";
import {
  commerceErrorText,
  normalizeStoreUrl,
} from "@/integrations/utils/commerce";

export interface WooConnectFormProps {
  orgId: string | null;
}

/**
 * WooCommerce: the store's address, then the store's own approve screen,
 * which creates the keys for us. Some hosts block that screen, so pasting
 * keys made by hand is one click away.
 */
export function WooConnectForm({ orgId }: WooConnectFormProps) {
  const [storeUrl, setStoreUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [withKeys, setWithKeys] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = normalizeStoreUrl(storeUrl);
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }
    setError(null);
    setPending(true);
    try {
      const url = await commerceService.wooConnect(
        parsed.url,
        orgId ?? undefined
      );
      window.location.assign(url);
    } catch (err) {
      setError(commerceErrorText(err));
      setPending(false);
    }
  };

  if (withKeys) {
    return (
      <WooKeysForm initialUrl={storeUrl} onBack={() => setWithKeys(false)} />
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="woo-store-url">Store address</Label>
        <Input
          id="woo-store-url"
          value={storeUrl}
          onChange={(e) => {
            setStoreUrl(e.target.value);
            setError(null);
          }}
          placeholder="https://shop.example.com"
          inputMode="url"
          autoComplete="url"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby="woo-store-url-hint"
        />
        <p id="woo-store-url-hint" className="text-xs text-muted-foreground">
          The https:// address of the WordPress site running WooCommerce.
        </p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm" disabled={pending || !storeUrl.trim()}>
          {pending ? "Opening your store…" : "Connect WooCommerce"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setWithKeys(true)}
        >
          Paste keys instead
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        You&apos;ll approve read and write access in your store, then come back
        here. Write access is only for adding our webhooks.
      </p>
    </form>
  );
}
