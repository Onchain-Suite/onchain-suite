"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

import { useAccountOrg } from "@/hooks/client/use-account-org";

import { audienceQueries } from "@/audience";
import type {
  CommerceOrdersSince,
  CommerceProvider,
  CommerceSettingsState,
} from "@/integrations/contracts";
import {
  useCommerceMutations,
  useCommerceSettings,
} from "@/integrations/hooks/use-commerce";
import {
  commerceErrorText,
  ORDERS_SINCE,
  tagsError,
} from "@/integrations/utils/commerce";
import { parseTags } from "@/integrations/utils/lead-ads";

const NO_LIST = "__none";

export interface CommerceSettingsFormProps {
  provider: CommerceProvider;
}

/** Where the store's customers land: a list, tags, how far back orders go,
 *  and (Shopify) whether people with no marketing consent come in, held. */
export function CommerceSettingsForm({ provider }: CommerceSettingsFormProps) {
  const settings = useCommerceSettings(provider, true);
  if (settings.isLoading)
    return <Skeleton className="h-40 w-full rounded-xl" />;
  if (!settings.data) return null;
  return (
    <SettingsFields
      key={settings.data.updatedAt ?? "defaults"}
      provider={provider}
      initial={settings.data}
    />
  );
}

interface SettingsFieldsProps {
  provider: CommerceProvider;
  initial: CommerceSettingsState;
}

function SettingsFields({ provider, initial }: SettingsFieldsProps) {
  const { organizationId } = useAccountOrg();
  const { saveSettings } = useCommerceMutations(provider);
  const listsQuery = useQuery(
    audienceQueries.segments({ limit: 100 }, organizationId)
  );
  const lists = useMemo(
    () => (listsQuery.data ?? []).map((s) => ({ id: s.id, name: s.name })),
    [listsQuery.data]
  );
  const [listId, setListId] = useState(initial.listId);
  const [tags, setTags] = useState(initial.tags.join(", "));
  const [ordersSince, setOrdersSince] = useState(initial.ordersSince);
  const [nonSubscribed, setNonSubscribed] = useState(
    initial.importNonSubscribed
  );
  const parsedTags = parseTags(tags);
  const tagProblem = tagsError(parsedTags);

  const save = () =>
    saveSettings.mutate(
      {
        listId,
        tags: parsedTags,
        ordersSince,
        importNonSubscribed: nonSubscribed,
      },
      {
        onSuccess: () => toast.success("Settings saved"),
        onError: (e) => toast.error(commerceErrorText(e)),
      }
    );

  return (
    <section
      aria-labelledby={`${provider}-settings`}
      className="flex flex-col gap-4"
    >
      <h3
        id={`${provider}-settings`}
        className="text-sm font-medium text-foreground"
      >
        Where customers land
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${provider}-list`}>Add to list</Label>
          <Select
            value={listId ?? NO_LIST}
            onValueChange={(v) => setListId(v === NO_LIST ? null : v)}
          >
            <SelectTrigger id={`${provider}-list`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_LIST}>No list</SelectItem>
              {lists.map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${provider}-orders`}>Orders from</Label>
          <Select
            value={ordersSince}
            onValueChange={(v) => setOrdersSince(v as CommerceOrdersSince)}
          >
            <SelectTrigger id={`${provider}-orders`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ORDERS_SINCE.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${provider}-tags`}>Tags</Label>
        <Input
          id={`${provider}-tags`}
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="customer, shop"
          aria-invalid={tagProblem ? true : undefined}
        />
        <p
          className={
            tagProblem
              ? "text-xs text-destructive"
              : "text-xs text-muted-foreground"
          }
        >
          {tagProblem ??
            "Comma separated. Every customer from the store gets them."}
        </p>
      </div>
      {provider === "shopify" ? (
        <div className="flex items-start gap-2">
          <Checkbox
            id="shopify-non-subscribed"
            checked={nonSubscribed}
            onCheckedChange={(v) => setNonSubscribed(v === true)}
            className="mt-0.5"
          />
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="shopify-non-subscribed">
              Also import customers who haven&apos;t subscribed
            </Label>
            <p className="text-xs text-muted-foreground">
              They come in held, not mailable: they get no marketing email until
              they opt in. Unsubscribed customers always come in suppressed.
            </p>
          </div>
        </div>
      ) : null}
      {provider === "shopify" && ordersSince !== "30d" ? (
        <p className="text-xs text-muted-foreground">
          Shopify shares orders older than 60 days only when the app has access
          to all orders.
        </p>
      ) : null}
      <Button
        size="sm"
        className="self-start"
        disabled={saveSettings.isPending || tagProblem !== null}
        onClick={save}
      >
        {saveSettings.isPending ? "Saving…" : "Save settings"}
      </Button>
    </section>
  );
}
