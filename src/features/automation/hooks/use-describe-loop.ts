"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { automationService } from "../automation.service";
import { buildProtocolAutomation } from "../data/protocol-templates";
import { aiTemplate } from "../utils/ai-template";
import { readCreatedAutomationId } from "../utils/created-automation";

/**
 * "Describe it": sends the sentence to the AI endpoint, turns the returned
 * step DSL into a draft Loop with the same builder the Plays use, creates it
 * and opens the builder.
 */
export function useDescribeLoop() {
  const router = useRouter();
  const describe = useMutation({
    mutationFn: async (text: string) => {
      const described = await automationService.describeAutomation(text);
      const body = buildProtocolAutomation(aiTemplate(described), Date.now());
      return automationService.createAutomation(body);
    },
    onSuccess: (res) => {
      const id = readCreatedAutomationId(res);
      if (id) {
        router.push(`/automations/${id}`);
        return;
      }
      toast.error("Loop created but could not open the builder.");
    },
    onError: (err: unknown) => {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "Couldn't turn that into a Loop. Try rephrasing."
      );
    },
  });
  return { describe: describe.mutate, busy: describe.isPending };
}
