"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";

import { PageHeader } from "@/components/page/page-header";

import { useMyOrgRole } from "@/hooks/client/use-my-org-role";

import { ImportGateDialog } from "./import-gate-dialog";
import { ImportReportDialog } from "./import-report-dialog";
import { ExportSection } from "@/audience/components/import-export/export/export-section";
import { ArrowLeftIcon } from "@/audience/components/import-export/icons";
import { ImportFailureCard } from "@/audience/components/import-export/import/import-failure-card";
import { ImportMappingStep } from "@/audience/components/import-export/import/import-mapping-step";
import { ImportStepper } from "@/audience/components/import-export/import/import-stepper";
import { ImportSuccessCard } from "@/audience/components/import-export/import/import-success-card";
import { ImportUploadSection } from "@/audience/components/import-export/import/import-upload-section";
import { ImportExportTabs } from "@/audience/components/import-export/import-export-tabs";
import { useExportFlow } from "@/audience/hooks/use-export-flow";
import { useImportFlow } from "@/audience/hooks/use-import-flow";
import type { ActiveTab } from "@/audience/types/import-export";

export default function ImportExportPage() {
  // Owner-only: the "upgrade & import" path starts a plan-upgrade checkout, which
  // is OWNER-guarded on the backend. Cosmetic gating so non-owners don't see a
  // button that would 403.
  const { role: myOrgRole } = useMyOrgRole();
  const [activeTab, setActiveTab] = useState<ActiveTab>("import");
  const flow = useImportFlow();
  const exportFlow = useExportFlow();
  const { progress, submit, reportTarget, setReportTarget, resetImport } = flow;
  const { importStep, importFailure, importResult, importJobId } = progress;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="mx-auto w-full max-w-7xl space-y-6 text-foreground"
    >
      <Link
        href="/audience"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to Audience
      </Link>

      <PageHeader
        title="Import / Export"
        description="Bulk import contacts or export your audience data."
        actions={
          importStep === "upload" ? (
            <ImportExportTabs activeTab={activeTab} onChange={setActiveTab} />
          ) : undefined
        }
      />

      <div className="space-y-6">
        {importStep !== "upload" && (
          <ImportStepper importStep={importStep} onRestart={resetImport} />
        )}

        {importStep === "upload" && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: 0.05 }}
            className="space-y-8"
          >
            {activeTab === "import" && <ImportUploadSection flow={flow} />}
            {activeTab === "export" && <ExportSection flow={exportFlow} />}
          </motion.div>
        )}

        {importStep === "mapping" && <ImportMappingStep flow={flow} />}

        {importStep === "complete" && importFailure ? (
          <ImportFailureCard
            message={importFailure.message}
            onRetry={resetImport}
          />
        ) : null}

        {importStep === "complete" && !importFailure && importResult ? (
          <ImportSuccessCard
            result={importResult}
            hasJob={Boolean(importJobId)}
            onImportMore={resetImport}
            onDownloadRejected={() =>
              progress.downloadImportRejectedMutation.mutate()
            }
            onDownloadSuppressed={() =>
              progress.downloadImportSuppressedMutation.mutate()
            }
            onDownloadErrors={() =>
              progress.downloadImportErrorsMutation.mutate()
            }
            rejectedPending={progress.downloadImportRejectedMutation.isPending}
            suppressedPending={
              progress.downloadImportSuppressedMutation.isPending
            }
            errorsPending={progress.downloadImportErrorsMutation.isPending}
          />
        ) : null}
      </div>

      <ImportGateDialog
        open={submit.gateEstimate !== null}
        estimate={submit.gateEstimate}
        busy={submit.importMutation.isPending || submit.isImporting}
        upgradeBusy={submit.upgradeImportMutation.isPending}
        onClose={submit.closeGate}
        onProceed={() => {
          submit.closeGate();
          submit.runImport();
        }}
        // Owner-only: the upgrade path starts a plan checkout (OWNER-guarded).
        // Non-owners keep the quarantine ("Import anyway") + the Billing link.
        onUpgradeImport={
          myOrgRole === "OWNER"
            ? () => submit.upgradeImportMutation.mutate()
            : undefined
        }
      />

      <ImportReportDialog
        jobId={reportTarget?.jobId ?? null}
        fileName={reportTarget?.fileName}
        onClose={() => setReportTarget(null)}
      />
    </motion.div>
  );
}
