"use client";

import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { useAccountOrg } from "@/hooks/client/use-account-org";
import { useMyOrgRole } from "@/hooks/client/use-my-org-role";

import { type ConfirmCopy, LeadAdsActions } from "../lead-ads/lead-ads-actions";
import { LeadAdsCredentials } from "../lead-ads/lead-ads-credentials";
import { NotAvailable } from "../not-available";
import { WordPressForms } from "./wordpress-forms";
import { WordPressPluginGuide } from "./wordpress-plugin-guide";
import { WordPressStatus } from "./wordpress-status";
import { WordPressTestCard } from "./wordpress-test-card";
import { WordPressUrlOptions } from "./wordpress-url-options";
import {
  useWordPressEndpoint,
  useWordPressMutations,
} from "@/integrations/hooks/use-wordpress";
import { isNotDeployed } from "@/integrations/utils/connection-errors";
import { wordpressErrorText } from "@/integrations/utils/wordpress";

const NAME = "WordPress";

const CONFIRM: Readonly<Record<"rotate" | "remove", ConfirmCopy>> = {
  rotate: {
    title: "Rotate the URL and key?",
    body: "You get a new URL and key, and the old ones stop working straight away. Every form plugin set up with the old settings stops sending submissions until you paste the new URL and key into it.",
    cta: "Rotate",
  },
  remove: {
    title: "Delete the WordPress endpoint?",
    body: "The URL stops working and your form plugins can no longer send submissions here. Contacts already received stay, and each form's list and tags are kept in case you create a new endpoint.",
    cta: "Delete endpoint",
  },
};

/**
 * WordPress forms: one URL and key for the workspace, where to paste them in
 * each form plugin, a dry-run test, and where each form's submissions go.
 * Creating the URL is an explicit click, never on open. Settings are
 * OWNER/ADMIN only.
 */
export function WordPressPanel() {
  const { organizationId } = useAccountOrg();
  const { role, loading: roleLoading } = useMyOrgRole();
  const canManage = role === "OWNER" || role === "ADMIN";
  const query = useWordPressEndpoint(organizationId, canManage);
  const { create, rotate, remove } = useWordPressMutations(organizationId);

  if (roleLoading || (canManage && query.isLoading)) {
    return <Skeleton className="h-40 w-full rounded-xl" />;
  }
  if (!canManage) {
    return (
      <Alert>
        <AlertDescription>
          Ask a workspace owner or admin to connect {NAME}.
        </AlertDescription>
      </Alert>
    );
  }
  if (query.error) {
    return isNotDeployed(query.error) ? (
      <NotAvailable name={NAME} />
    ) : (
      <Alert variant="destructive">
        <AlertDescription>{wordpressErrorText(query.error)}</AlertDescription>
      </Alert>
    );
  }

  const endpoint = query.data;
  if (!endpoint) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm text-muted-foreground">
          Create a URL and key for this workspace, then paste both into your
          form plugin&apos;s webhook settings.
        </p>
        <Button
          size="sm"
          disabled={create.isPending}
          onClick={() =>
            create.mutate(undefined, {
              onError: (e) =>
                isNotDeployed(e)
                  ? toast.message("WordPress isn't available yet.")
                  : toast.error(wordpressErrorText(e)),
            })
          }
        >
          {create.isPending ? "Creating…" : "Create URL and key"}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <WordPressStatus endpoint={endpoint} />
      <LeadAdsCredentials endpoint={endpoint} />
      <WordPressUrlOptions url={endpoint.url} />
      <WordPressPluginGuide />
      <WordPressTestCard
        url={endpoint.url}
        test={endpoint.lastTest}
        checking={query.isFetching}
        onCheckAgain={() => query.refetch()}
      />
      <div className="flex flex-col gap-1 text-sm text-muted-foreground">
        <p>
          Each submission arrives as a contact. Email is optional: a form with
          only a wallet field still makes a contact, keyed by that wallet. A
          wallet is read only from a field named for it, never from one about
          someone else&apos;s address.
        </p>
        <p>
          A form message isn&apos;t a marketing opt-in. Only a ticked opt-in box
          opts someone in, unless you mark the form as a sign-up form below.
          Everyone else is held as pending until they confirm.
        </p>
      </div>
      <WordPressForms orgId={organizationId} lastTest={endpoint.lastTest} />
      <LeadAdsActions
        pending={rotate.isPending || remove.isPending}
        confirm={CONFIRM}
        removeLabel="Delete endpoint"
        onRotate={() =>
          rotate.mutate(undefined, {
            onSuccess: () =>
              toast.success(
                "New URL and key ready. Paste them into every form plugin."
              ),
            onError: (e) => toast.error(wordpressErrorText(e)),
          })
        }
        onRemove={() =>
          remove.mutate(undefined, {
            onSuccess: () => toast.success("WordPress endpoint deleted"),
            onError: (e) => toast.error(wordpressErrorText(e)),
          })
        }
      />
    </div>
  );
}
