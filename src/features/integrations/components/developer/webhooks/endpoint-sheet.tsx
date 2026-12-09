"use client";

import {
  Delete02Icon,
  PencilEdit02Icon,
  SentIcon,
} from "@hugeicons/core-free-icons";

import { Icon } from "@/components/common";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { HealthBadge } from "../board/health-badge";
import { DeliveryLog } from "./delivery-log";
import { EndpointOverview } from "./endpoint-overview";
import type {
  WebhookEndpoint,
  WebhookEndpointStats,
} from "@/integrations/contracts";
import { webhookHealth } from "@/integrations/utils/developer";

export interface EndpointSheetProps {
  /** The endpoint to show; null closes the sheet. */
  hook: WebhookEndpoint | null;
  stats: WebhookEndpointStats | undefined;
  windowHours: number;
  /** A test or a removal is in flight. */
  busy: boolean;
  /**
   * A pause or resume is being saved. The switch waits for it: two saves in
   * flight can land out of order and leave deliveries the opposite of what
   * was last chosen.
   */
  toggling: boolean;
  onToggle: (active: boolean) => void;
  onResume: () => void;
  onTest: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onClose: () => void;
}

/**
 * One endpoint, wide enough to read: its switch and actions on top, then its
 * delivery log (every attempt, with replay) and its settings (events, signing
 * secret and how to verify).
 */
export function EndpointSheet({
  hook,
  stats,
  windowHours,
  busy,
  toggling,
  onToggle,
  onResume,
  onTest,
  onEdit,
  onRemove,
  onClose,
}: EndpointSheetProps) {
  return (
    <Dialog
      open={hook !== null}
      onOpenChange={(open) => (!open ? onClose() : undefined)}
    >
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-5xl">
        {hook ? (
          <EndpointSheetBody
            hook={hook}
            stats={stats}
            windowHours={windowHours}
            busy={busy}
            toggling={toggling}
            onToggle={onToggle}
            onResume={onResume}
            onTest={onTest}
            onEdit={onEdit}
            onRemove={onRemove}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

type BodyProps = Omit<EndpointSheetProps, "hook" | "onClose"> & {
  hook: WebhookEndpoint;
};

function EndpointSheetBody({
  hook,
  stats,
  windowHours,
  busy,
  toggling,
  onToggle,
  onResume,
  onTest,
  onEdit,
  onRemove,
}: BodyProps) {
  const health = webhookHealth(hook);
  const paused = hook.status === "paused";
  return (
    <section aria-label="Endpoint" className="flex min-w-0 flex-col gap-5">
      <DialogHeader className="gap-3 pr-8">
        <div className="flex flex-wrap items-center gap-2">
          <HealthBadge tone={health.tone} dot>
            {health.text}
          </HealthBadge>
        </div>
        <DialogTitle className="font-mono text-base break-all">
          {hook.url}
        </DialogTitle>
        <DialogDescription>
          {hook.events.length > 0
            ? hook.events.join(" · ")
            : "Not subscribed to any events"}
        </DialogDescription>
        <div className="flex flex-wrap items-center gap-2">
          <label className="mr-1 inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Switch
              checked={!paused}
              disabled={toggling}
              onCheckedChange={onToggle}
              aria-label="Active"
            />
            Active
          </label>
          <Button
            size="sm"
            variant="outline"
            type="button"
            disabled={busy || paused}
            title={
              paused ? "Turn the endpoint on to send it a test" : undefined
            }
            onClick={onTest}
          >
            <Icon icon={SentIcon} className="size-3.5" />
            Send test
          </Button>
          <Button size="sm" variant="ghost" type="button" onClick={onEdit}>
            <Icon icon={PencilEdit02Icon} className="size-3.5" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            type="button"
            disabled={busy}
            aria-label="Remove endpoint"
            onClick={onRemove}
            className="text-destructive hover:text-destructive"
          >
            <Icon icon={Delete02Icon} className="size-3.5" />
            Remove
          </Button>
        </div>
      </DialogHeader>

      {hook.status === "failing" ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Deliveries stopped after repeated failures. Fix your endpoint,
              then resume: nothing is sent to it until you do.
            </span>
            <Button
              size="sm"
              variant="outline"
              type="button"
              disabled={toggling}
              onClick={onResume}
            >
              Resume deliveries
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <Tabs defaultValue="deliveries" className="gap-4">
        <TabsList>
          <TabsTrigger value="deliveries">Deliveries</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="deliveries">
          <DeliveryLog
            endpointId={hook.id}
            onTest={onTest}
            testDisabled={busy || paused}
          />
        </TabsContent>
        <TabsContent value="settings">
          <EndpointOverview
            hook={hook}
            stats={stats}
            windowHours={windowHours}
          />
        </TabsContent>
      </Tabs>
    </section>
  );
}
