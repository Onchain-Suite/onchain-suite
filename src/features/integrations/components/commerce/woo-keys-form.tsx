"use client";

import { type FormEvent, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useCommerceMutations } from "@/integrations/hooks/use-commerce";
import {
  commerceErrorText,
  normalizeStoreUrl,
} from "@/integrations/utils/commerce";

export interface WooKeysFormProps {
  initialUrl?: string;
  onBack: () => void;
}

/** Connect WooCommerce with REST API keys made by hand in WordPress. */
export function WooKeysForm({ initialUrl = "", onBack }: WooKeysFormProps) {
  const { wooKeys } = useCommerceMutations("woocommerce");
  const [storeUrl, setStoreUrl] = useState(initialUrl);
  const [consumerKey, setConsumerKey] = useState("");
  const [consumerSecret, setConsumerSecret] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = normalizeStoreUrl(storeUrl);
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }
    setError(null);
    wooKeys.mutate(
      {
        storeUrl: parsed.url,
        consumerKey: consumerKey.trim(),
        consumerSecret: consumerSecret.trim(),
      },
      {
        onSuccess: () => toast.success("WooCommerce connected"),
        onError: (err) => setError(commerceErrorText(err)),
      }
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <ol className="list-decimal space-y-1 pl-4 text-xs text-muted-foreground">
        <li>
          In WordPress, open WooCommerce → Settings → Advanced → REST API.
        </li>
        <li>Add a key with Read/Write permission.</li>
        <li>Paste the consumer key and secret here.</li>
      </ol>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="woo-keys-url">Store address</Label>
        <Input
          id="woo-keys-url"
          value={storeUrl}
          onChange={(e) => setStoreUrl(e.target.value)}
          placeholder="https://shop.example.com"
          inputMode="url"
          spellCheck={false}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="woo-keys-ck">Consumer key</Label>
        <Input
          id="woo-keys-ck"
          value={consumerKey}
          onChange={(e) => setConsumerKey(e.target.value)}
          placeholder="ck_…"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="woo-keys-cs">Consumer secret</Label>
        <Input
          id="woo-keys-cs"
          type="password"
          value={consumerSecret}
          onChange={(e) => setConsumerSecret(e.target.value)}
          placeholder="cs_…"
          autoComplete="off"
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
          disabled={
            wooKeys.isPending ||
            !storeUrl.trim() ||
            !consumerKey.trim() ||
            !consumerSecret.trim()
          }
        >
          {wooKeys.isPending ? "Checking keys…" : "Connect with keys"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onBack}>
          Back
        </Button>
      </div>
    </form>
  );
}
