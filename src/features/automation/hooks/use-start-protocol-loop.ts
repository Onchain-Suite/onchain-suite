"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { automationService } from "../automation.service";
import {
  buildProtocolAutomation,
  type ProtocolTemplate,
} from "../data/protocol-templates";
import { readCreatedAutomationId } from "../utils/created-automation";

/**
 * Creates a real draft from a standard Loop and opens it in the builder. One
 * at a time: a second click would create a second draft, so `start` ignores
 * calls while one is in flight.
 */
export function useStartProtocolLoop() {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: (template: ProtocolTemplate) =>
      automationService.createAutomation(
        buildProtocolAutomation(template, Date.now())
      ),
    onSuccess: (res) => {
      const id = readCreatedAutomationId(res);
      if (id) {
        router.push(`/automations/${id}`);
        return;
      }
      setPending(null);
      toast.error("The Loop was created, but the builder could not open it.");
    },
    onError: (err: unknown) => {
      setPending(null);
      toast.error(
        err instanceof Error ? err.message : "Couldn't create the Loop"
      );
    },
  });

  const start = (template: ProtocolTemplate) => {
    if (pending) return;
    setPending(template.id);
    create.mutate(template);
  };

  return { start, pending, busy: pending !== null };
}
