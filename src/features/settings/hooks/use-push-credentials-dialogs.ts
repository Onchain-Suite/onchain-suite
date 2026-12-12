"use client";

import { useState } from "react";

import { useStableCallback } from "@/hooks/client/use-stable-callback";

import type { PushProvider } from "../push-credentials.service";

/** Which push-credential dialog is open; every handler is identity-stable. */
export function usePushCredentialsDialogs() {
  const [apnsOpen, setApnsOpen] = useState(false);
  const [fcmOpen, setFcmOpen] = useState(false);
  const [removing, setRemoving] = useState<PushProvider | null>(null);

  const openApns = useStableCallback(() => setApnsOpen(true));
  const openFcm = useStableCallback(() => setFcmOpen(true));
  const removeApns = useStableCallback(() => setRemoving("apns"));
  const removeFcm = useStableCallback(() => setRemoving("fcm"));
  const onRemoveOpenChange = useStableCallback((open: boolean) => {
    if (!open) setRemoving(null);
  });

  return {
    apnsOpen,
    setApnsOpen,
    fcmOpen,
    setFcmOpen,
    removing,
    openApns,
    openFcm,
    removeApns,
    removeFcm,
    onRemoveOpenChange,
  };
}
