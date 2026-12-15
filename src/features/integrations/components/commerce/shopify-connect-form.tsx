"use client";

import { type FormEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { commerceService } from "@/integrations/commerce.service";
import {
  commerceErrorMessage,
  commerceErrorText,
  normalizeShopDomain,
} from "@/integrations/utils/commerce";

export interface ShopifyConnectFormProps {
  orgId: string | null;
  /** From Shopify's install link (`?connect=shopify&shop=`). */
  initialShop?: string | null;
}

/**
 * Shopify: the store's name, then Shopify's own approve screen. Accepts
 * `acme`, `acme.myshopify.com` or a pasted admin URL, and says what it will
 * connect before leaving.
 */
export function ShopifyConnectForm({
  orgId,
  initialShop = null,
}: ShopifyConnectFormProps) {
  const [shop, setShop] = useState(initialShop ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const domain = normalizeShopDomain(shop);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!domain) {
      setError(commerceErrorMessage("SHOPIFY_INVALID_SHOP"));
      return;
    }
    setError(null);
    setPending(true);
    try {
      const url = await commerceService.shopifyConnect(
        domain,
        orgId ?? undefined
      );
      window.location.assign(url);
    } catch (err) {
      setError(commerceErrorText(err));
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="shopify-shop">Store address</Label>
        <Input
          id="shopify-shop"
          value={shop}
          onChange={(e) => {
            setShop(e.target.value);
            setError(null);
          }}
          placeholder="acme.myshopify.com"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby="shopify-shop-hint"
        />
        <p id="shopify-shop-hint" className="text-xs text-muted-foreground">
          {domain && shop.trim() !== domain
            ? `We'll connect ${domain}.`
            : "Your store's myshopify.com name. A store name or admin link works too."}
        </p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        size="sm"
        className="self-start"
        disabled={pending || !shop.trim()}
      >
        {pending ? "Opening Shopify…" : "Connect Shopify"}
      </Button>
      <p className="text-xs text-muted-foreground">
        You&apos;ll approve the app in Shopify, then come back here.
      </p>
    </form>
  );
}
