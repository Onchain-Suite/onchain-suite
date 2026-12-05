"use client";
import { Alert02Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import type { UseFormReturn } from "react-hook-form";
import { useWatch } from "react-hook-form";

import { hugeicon } from "@/components/common";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { SubjectLineInput } from "./subject-line-input";
import type { CampaignFormData } from "@/campaigns/validations";
import { channelSetupHref } from "@/channels";
import type { SenderIdentity } from "@/settings";

const ExclamationTriangleIcon = hugeicon(
  Alert02Icon,
  "ExclamationTriangleIcon"
);

/** The slice of a verified sender identity the message step reads. */
export type VerifiedSenderOption = Pick<
  SenderIdentity,
  "id" | "email" | "name" | "isDefault"
>;

export interface EmailMessageFormProps {
  form: UseFormReturn<CampaignFormData>;
  verifiedSenderIdentities: VerifiedSenderOption[];
  senderIdentitiesLoading: boolean;
}

export function EmailMessageForm({
  form,
  verifiedSenderIdentities,
  senderIdentitiesLoading,
}: EmailMessageFormProps) {
  const useReplyTo = useWatch({ control: form.control, name: "useReplyTo" });
  const selectedSenderEmail = useWatch({
    control: form.control,
    name: "senderEmail",
  });

  const trimmedSenderEmail = (selectedSenderEmail ?? "").trim().toLowerCase();
  const matchesVerifiedSender = verifiedSenderIdentities.some(
    (identity) => identity.email.toLowerCase() === trimmedSenderEmail
  );
  const hasVerifiedSenders = verifiedSenderIdentities.length > 0;
  // What the campaign WOULD send as if the name field is left blank.
  const inheritedSenderName =
    verifiedSenderIdentities.find(
      (i) => i.email.toLowerCase() === trimmedSenderEmail
    )?.name ?? "";

  /**
   * Select the identity this campaign sends as.
   *
   * This used to COPY `identity.name` into the form, which is how a dead
   * snapshot got onto every campaign: the copy happened once, at pick time, and
   * nothing refreshed it afterwards. Correcting the name in Settings then
   * changed nothing, because the campaign carried its own stale copy and the
   * backend preferred it. One org sent five campaigns under a misspelling it
   * had already fixed.
   *
   * The name is now inherited from the identity at render time, so picking a
   * sender sets the link and CLEARS the name. Typing in the Sender name field
   * below is still an explicit override and is still honoured.
   */
  const pickSender = (email: string) => {
    const identity = verifiedSenderIdentities.find((i) => i.email === email);
    if (!identity) return;
    const opts = {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    } as const;
    form.setValue("senderEmail", identity.email, opts);
    form.setValue("senderIdentityId", identity.id, opts);
    form.setValue("senderName", "", opts);
  };

  return (
    <div className="space-y-6">
      <FormField
        control={form.control}
        name="emailSubject"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-sm font-medium">Subject line</FormLabel>
            <FormControl>
              <SubjectLineInput value={field.value} onChange={field.onChange} />
            </FormControl>
            <FormDescription>
              Keep it under 60 characters so it doesn&apos;t truncate on mobile.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="previewText"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-sm font-medium">Preview text</FormLabel>
            <FormControl>
              <Input
                {...field}
                className="h-10 rounded-xl border-border bg-background transition-all duration-300"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {hasVerifiedSenders ? (
        <FormField
          control={form.control}
          name="senderEmail"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium">Send as</FormLabel>
              <FormControl>
                <Select
                  value={matchesVerifiedSender ? (field.value ?? "") : ""}
                  onValueChange={(value) => pickSender(value)}
                >
                  <SelectTrigger className="h-10 w-full rounded-xl border-border bg-background text-sm">
                    <SelectValue placeholder="Select a verified sender" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {verifiedSenderIdentities.map((identity) => (
                      <SelectItem key={identity.id} value={identity.email}>
                        <span className="flex flex-col text-left">
                          <span className="text-sm font-medium text-foreground">
                            {identity.name}
                            {identity.isDefault ? " · Default" : ""}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {identity.email}
                          </span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormDescription>
                Verified senders only - manage them in{" "}
                <Link
                  href="/settings?tab=account"
                  className="text-link hover:underline"
                >
                  Settings → Sending
                </Link>
                .
              </FormDescription>
            </FormItem>
          )}
        />
      ) : (
        <>
          {!senderIdentitiesLoading ? (
            <div className="flex gap-3 rounded-xl border border-warning/40 bg-warning/10 p-3">
              <ExclamationTriangleIcon
                className="mt-0.5 h-5 w-5 shrink-0 text-warning"
                aria-hidden="true"
              />
              <div className="text-sm leading-relaxed text-warning">
                <p className="font-medium">
                  No verified sending domain. Branded email can&apos;t send
                  until you verify one in{" "}
                  <Link
                    href={channelSetupHref("email")}
                    className="font-medium underline underline-offset-2"
                  >
                    Integrations → Channels → Email
                  </Link>
                  . In-app push is unaffected.
                </p>
              </div>
            </div>
          ) : null}

          <FormField
            control={form.control}
            name="senderName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-1 text-sm font-medium">
                  Sender name
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder={inheritedSenderName || "Sender name"}
                    className="h-10 rounded-xl border-border bg-background"
                  />
                </FormControl>
                <FormDescription>
                  {inheritedSenderName && !field.value
                    ? `Using “${inheritedSenderName}” from the sender address. Correcting it in Settings updates this campaign too. Type here to override it just for this campaign.`
                    : "Leave blank to use the name on the sender address, so a change in Settings flows through."}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="senderEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-1 text-sm font-medium">
                  Sender email
                  <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="email"
                    placeholder="support@company.com"
                    className="h-10 rounded-xl border-border bg-background"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </>
      )}

      <div className="space-y-3">
        <FormField
          control={form.control}
          name="useReplyTo"
          render={({ field }) => (
            <FormItem className="flex items-center gap-2 space-y-0">
              <FormControl>
                <Checkbox
                  checked={!field.value}
                  onCheckedChange={(value) => field.onChange(!value)}
                  className="rounded data-[state=checked]:border-primary data-[state=checked]:bg-primary"
                />
              </FormControl>
              <FormLabel className="cursor-pointer text-sm font-medium">
                Send replies to a different address
              </FormLabel>
            </FormItem>
          )}
        />

        {!useReplyTo && (
          <FormField
            control={form.control}
            name="replyToEmail"
            render={({ field }) => (
              <FormItem className="animate-in fade-in slide-in-from-top-2 duration-300">
                <FormLabel className="flex items-center gap-1 text-sm font-medium">
                  Reply-to email address
                  <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="email"
                    placeholder="reply@example.com"
                    className="h-10 rounded-xl border-border bg-background"
                  />
                </FormControl>
                <FormDescription>
                  Replies to this email go here instead of the sender address.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
      </div>
    </div>
  );
}
