"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useState,
} from "react";
import { toast } from "sonner";

import { formatCount } from "@/utils/number-format";

import type { ImportDestination } from "./use-import-destination";
import {
  type AudienceImportEstimate,
  type AudienceImportExportFormat,
  audienceService,
} from "@/audience/audience.service";
import { ESTIMATE_MAX_BYTES } from "@/audience/constants/import-export";
import { uploadImportFile } from "@/audience/imports/upload-import-file";
import type {
  CSVColumn,
  EstimateImportVars,
  ImportHistoryItem,
} from "@/audience/types/import-export";
import {
  type ConsentDraft,
  consentDraftError,
  toConsentDeclaration,
} from "@/audience/utils/consent";
import { importErrorMessage } from "@/audience/utils/import-error";
import { buildColumnMapping } from "@/audience/utils/import-export/csv-columns";
import { toIsoNow } from "@/audience/utils/import-export/format";
import {
  buildImportQuery,
  detectImportFormat,
} from "@/audience/utils/import-export/import-format";

interface UseImportSubmitArgs {
  uploadedFile: File | null;
  csvColumns: CSVColumn[];
  selectedImportFormat: AudienceImportExportFormat | null;
  importPlatform: string;
  destination: ImportDestination;
  consentDraft: ConsentDraft;
  chainRequired: boolean;
  setImportJobId: Dispatch<SetStateAction<string | null>>;
  setImportHistory: Dispatch<SetStateAction<ImportHistoryItem[]>>;
}

/** Starting an import: the pre-import estimate gate, the import, and upgrade. */
export function useImportSubmit({
  uploadedFile,
  csvColumns,
  selectedImportFormat,
  importPlatform,
  destination,
  consentDraft,
  chainRequired,
  setImportJobId,
  setImportHistory,
}: UseImportSubmitArgs) {
  const router = useRouter();
  const { selectedListId, selectedChain, importTagList } = destination;
  const [isImporting, setIsImporting] = useState(false);
  // Pre-import gate: the estimate that opened it (wallet shortfall or cap
  // overflow), null when no gate is showing.
  const [gateEstimate, setGateEstimate] =
    useState<AudienceImportEstimate | null>(null);

  const importMutation = useMutation({
    mutationFn: async () => {
      if (!uploadedFile) throw new Error("No file selected");
      if (!selectedListId) throw new Error("IMPORT_LIST_REQUIRED");
      // Same rule as the button's disabled state, deliberately re-derived here
      // rather than trusting it: this is the guard that actually stops a bad
      // request, and the button can be bypassed (keyboard, a stale render).
      // Both must agree, which is why the condition lives in one module.
      if (chainRequired && !selectedChain)
        throw new Error("IMPORT_CHAIN_REQUIRED");
      const format = detectImportFormat(uploadedFile.name);
      if (!format) throw new Error("Unsupported file type");

      const mapping = format === "csv" ? buildColumnMapping(csvColumns) : {};
      const query = buildImportQuery({
        listId: selectedListId,
        chain: selectedChain,
        tags: importTagList,
      });

      // Backend 2026-11-22: every import declares how its contacts opted in,
      // inside the multipart `options` JSON (not a field of its own).
      const draftError = consentDraftError(consentDraft);
      if (draftError) throw new Error("IMPORT_CONSENT_REQUIRED");
      return uploadImportFile({
        file: uploadedFile,
        format,
        mapping: format === "csv" ? mapping : undefined,
        platform: importPlatform || undefined,
        query,
        options: { consent: toConsentDeclaration(consentDraft) },
      });
    },
    onMutate: () => {
      setIsImporting(true);
    },
    onSuccess: ({ jobId }) => {
      setImportJobId(jobId);
      if (uploadedFile && selectedImportFormat) {
        const entry: ImportHistoryItem = {
          jobId,
          fileName: uploadedFile.name,
          format: selectedImportFormat,
          createdAt: toIsoNow(),
          status: "queued",
        };
        setImportHistory((prev) =>
          [entry, ...prev.filter((x) => x.jobId !== jobId)].slice(0, 50)
        );
      }
      toast.success(
        "Import started - it runs in the background. We'll bring you back to your audience so you can watch the progress."
      );
      // Hand off to the audience page, which reads `?import=<jobId>` and shows a
      // live progress banner (the job outlives this page's local state).
      router.push(`/audience?import=${encodeURIComponent(jobId)}`);
    },
    onError: (e: unknown) => {
      toast.error(importErrorMessage(e));
    },
    onSettled: () => {
      setIsImporting(false);
    },
  });

  const runImport = () => {
    importMutation.mutateAsync().catch(() => undefined);
  };

  const estimateMutation = useMutation({
    mutationFn: (input: EstimateImportVars) =>
      audienceService.estimateImport({
        file: input.file,
        format: input.format,
        // Mirror the real import's dedupeKey so the cost estimate matches what
        // verification will actually bill.
        dedupeKey: "auto",
      }),
  });

  // "Upgrade & import": holds the over-cap import server-side and sends the user
  // to a plan-upgrade checkout; the backend resumes the import after payment. The
  // query/mapping mirror the real import so the held job runs identically.
  const upgradeImportMutation = useMutation({
    mutationFn: async () => {
      if (!uploadedFile) throw new Error("No file selected");
      if (!selectedListId) throw new Error("IMPORT_LIST_REQUIRED");
      const format = detectImportFormat(uploadedFile.name);
      if (!format) throw new Error("Unsupported file type");

      const mapping = format === "csv" ? buildColumnMapping(csvColumns) : {};
      const query = buildImportQuery({
        listId: selectedListId,
        chain: selectedChain,
        tags: importTagList,
      });

      const res = await audienceService.startImportUpgradeCheckout({
        file: uploadedFile,
        format,
        mapping: format === "csv" ? mapping : undefined,
        platform: importPlatform || undefined,
        query,
        billingCycle: "monthly",
        paymentMethod: "card",
      });
      // No-charge case: the plan already covers these contacts, so the backend
      // raised the capacity and the import is already running - there's nothing
      // to pay and nowhere to redirect.
      if (res.noChargeRequired || res.checkout === null) {
        return { noCharge: true as const, jobId: res.jobId };
      }
      const url = res.checkout?.url ?? res.checkout?.paymentUrl;
      if (!url)
        throw new Error("Upgrade checkout did not return a payment URL.");
      return { noCharge: false as const, url };
    },
    onSuccess: (result) => {
      setGateEstimate(null);
      if (result.noCharge) {
        toast.success(
          "Your plan already covers these contacts, so the import started right away - no charge. We'll bring you to your audience to watch the progress."
        );
        router.push(`/audience?import=${encodeURIComponent(result.jobId)}`);
        return;
      }
      toast.success(
        "Taking you to checkout. Your import resumes automatically once payment is confirmed."
      );
      window.location.href = result.url;
    },
    onError: (e: unknown) => {
      // The upgrade failed on checkout/billing, not the file. Close the gate
      // dialog so the error isn't shown competing with it, and use the
      // upgrade-context copy (never "check your file").
      setGateEstimate(null);
      toast.error(importErrorMessage(e, { context: "upgrade" }));
    },
  });

  const handleImport = async () => {
    if (!uploadedFile) return;
    if (!selectedListId) {
      runImport(); // let the import mutation surface IMPORT_LIST_REQUIRED
      return;
    }
    if (chainRequired && !selectedChain) {
      runImport(); // same: surface IMPORT_CHAIN_REQUIRED via the import path
      return;
    }

    const format = detectImportFormat(uploadedFile.name);

    // Gate only what we can cheaply estimate; otherwise go straight to import
    // (the backend still gates). The estimate is advisory - any failure falls
    // through to the real import rather than blocking a legitimate one.
    if (format && uploadedFile.size <= ESTIMATE_MAX_BYTES) {
      try {
        const estimate = await estimateMutation.mutateAsync({
          file: uploadedFile,
          format,
        });
        // The PAYG wallet shortfall still blocks (top up) - that's a real
        // per-address verification cost. A plan-cap overflow does NOT: under
        // import-first billing we import every contact and the grown size is
        // billed at the next renewal, so there's no upgrade gate - just a
        // non-blocking heads-up so the customer knows their plan will grow.
        if (estimate.willExceedBalance) {
          setGateEstimate(estimate);
          return;
        }
        if (estimate.overCapBy > 0) {
          toast(
            `Importing all ${formatCount(estimate.contacts)} contacts. The ${formatCount(estimate.overCapBy)} above your current plan size will be added to your plan and billed at your next renewal.`
          );
        }
      } catch {
        // Advisory only: fall through and let the import run + backend gate.
      }
    }

    runImport();
  };

  const closeGate = useCallback(() => setGateEstimate(null), []);

  return {
    isImporting,
    gateEstimate,
    closeGate,
    importMutation,
    estimateMutation,
    upgradeImportMutation,
    runImport,
    handleImport,
  };
}

export type ImportSubmit = ReturnType<typeof useImportSubmit>;
