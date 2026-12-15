"use client";

import { useSearchParams } from "next/navigation";

import { Alert, AlertDescription } from "@/components/reui/alert";
import { Skeleton } from "@/components/ui/skeleton";

import { NotAvailable } from "../apps/not-available";
import { CommerceConnected } from "./commerce-connected";
import { ShopifyConnectForm } from "./shopify-connect-form";
import { WooConnectForm } from "./woo-connect-form";
import type { CommerceProvider } from "@/integrations/contracts";
import { useCommerceStatus } from "@/integrations/hooks/use-commerce";
import { useConnections } from "@/integrations/hooks/use-connections";
import { COMMERCE_LABEL } from "@/integrations/utils/commerce";
import { isNotDeployed } from "@/integrations/utils/connection-errors";

export interface CommercePanelProps {
  provider: CommerceProvider;
}

/**
 * A store, end to end: connect it, then watch the sync, set where customers
 * land, pause or disconnect. The status read decides which: it is the one
 * source of truth for "connected" (Shopify's app install does not go through
 * the connections list).
 */
export function CommercePanel({ provider }: CommercePanelProps) {
  const { canManage, roleLoading, organizationId } = useConnections();
  const status = useCommerceStatus(provider);
  const searchParams = useSearchParams();
  const label = COMMERCE_LABEL[provider];

  if (roleLoading || status.isLoading) {
    return <Skeleton className="h-28 w-full rounded-xl" />;
  }
  if (status.error) {
    return isNotDeployed(status.error) ? (
      <NotAvailable name={label} />
    ) : (
      <Alert variant="destructive">
        <AlertDescription>{status.error.message}</AlertDescription>
      </Alert>
    );
  }
  const { data } = status;
  if (!data?.connected) {
    if (!canManage) {
      return (
        <Alert>
          <AlertDescription>
            Ask a workspace owner or admin to connect {label}.
          </AlertDescription>
        </Alert>
      );
    }
    return provider === "shopify" ? (
      <ShopifyConnectForm
        orgId={organizationId}
        initialShop={searchParams?.get("shop") ?? null}
      />
    ) : (
      <WooConnectForm orgId={organizationId} />
    );
  }
  return (
    <CommerceConnected
      provider={provider}
      status={data}
      canManage={canManage}
    />
  );
}
