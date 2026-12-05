import { request, requestBlob } from "./audience-request";
import type {
  AudienceImportEstimate,
  AudienceImportJobCreated,
  AudienceImportJobStatus,
  AudienceImportPreset,
  AudienceImportReport,
  AudienceJobCancelResult,
  CreateImportJobInput,
  EstimateImportInput,
  ImportUpgradeCheckout,
  ImportUpgradeCheckoutInput,
} from "./contracts";
import { normalizeImportPresets } from "./utils/import-presets";

export const audienceImportsService = {
  /**
   * `GET /audience/imports/presets` - platform CSV-header presets for
   * `createImportJob`'s `platform` option. Callers cache this aggressively
   * (long `staleTime`) and degrade to the manual-only flow when it fails.
   */
  async listImportPresets(orgId?: string): Promise<AudienceImportPreset[]> {
    const payload = await request<unknown>(
      { method: "GET", url: "/audience/imports/presets" },
      orgId
    );
    return normalizeImportPresets(payload);
  },

  createImportJob(input: CreateImportJobInput, orgId?: string) {
    const fd = new FormData();
    fd.append("file", input.file);
    if (input.mapping && Object.keys(input.mapping).length > 0) {
      fd.append("mapping", JSON.stringify(input.mapping));
    }
    if (input.options && Object.keys(input.options).length > 0) {
      fd.append("options", JSON.stringify(input.options));
    }

    const params: Record<string, unknown> = { ...(input.query ?? {}) };
    if (input.format) params.format = input.format;
    if (input.platform && input.platform.trim().length > 0) {
      params.platform = input.platform.trim();
    }

    return request<AudienceImportJobCreated>(
      {
        method: "POST",
        url: "/audience/imports",
        data: fd,
        params,
        headers: { "Content-Type": "multipart/form-data" },
      },
      orgId
    );
  },

  /**
   * `POST /audience/imports/estimate` - dry pre-check (no writes): parses the
   * file to count rows, prices the PAYG verification against the wallet, and
   * reports plan contact-cap headroom. The import UI calls this after column
   * mapping to block on a wallet shortfall and warn on a cap overflow before it
   * commits the real import.
   */
  estimateImport(input: EstimateImportInput, orgId?: string) {
    const fd = new FormData();
    fd.append("file", input.file);
    const params: Record<string, unknown> = {};
    if (input.format) params.format = input.format;
    if (input.dedupeKey) params.dedupeKey = input.dedupeKey;
    return request<AudienceImportEstimate>(
      {
        method: "POST",
        url: "/audience/imports/estimate",
        data: fd,
        params,
        headers: { "Content-Type": "multipart/form-data" },
      },
      orgId
    );
  },

  /**
   * `POST /billing/checkout/import-upgrade` - the "upgrade & import" flow for an
   * over-cap import: holds the import server-side, starts a plan-upgrade checkout
   * sized to cover the whole file, and resumes the import on payment. Returns the
   * held job id and the checkout to redirect to. OWNER-only on the backend.
   */
  startImportUpgradeCheckout(
    input: ImportUpgradeCheckoutInput,
    orgId?: string
  ) {
    const fd = new FormData();
    fd.append("file", input.file);
    if (input.mapping && Object.keys(input.mapping).length > 0) {
      fd.append("mapping", JSON.stringify(input.mapping));
    }

    const params: Record<string, unknown> = { ...(input.query ?? {}) };
    if (input.format) params.format = input.format;
    if (input.platform && input.platform.trim().length > 0) {
      params.platform = input.platform.trim();
    }
    if (input.billingCycle) params.billingCycle = input.billingCycle;
    if (input.paymentMethod) params.paymentMethod = input.paymentMethod;

    return request<ImportUpgradeCheckout>(
      {
        method: "POST",
        url: "/billing/checkout/import-upgrade",
        data: fd,
        params,
        headers: { "Content-Type": "multipart/form-data" },
      },
      orgId
    );
  },

  getImportJob(jobId: string, orgId?: string) {
    return request<AudienceImportJobStatus>(
      { method: "GET", url: `/audience/imports/${encodeURIComponent(jobId)}` },
      orgId
    );
  },

  cancelImportJob(jobId: string, orgId?: string) {
    return request<AudienceJobCancelResult>(
      {
        method: "POST",
        url: `/audience/imports/${encodeURIComponent(jobId)}/cancel`,
      },
      orgId
    );
  },

  async downloadImportErrors(jobId: string, orgId?: string) {
    return requestBlob(
      `/audience/imports/${encodeURIComponent(jobId)}/errors`,
      orgId
    );
  },

  /** `GET /audience/imports/:jobId/report` - the per-import outcome breakdown. */
  getImportReport(jobId: string, orgId?: string) {
    return request<AudienceImportReport>(
      {
        method: "GET",
        url: `/audience/imports/${encodeURIComponent(jobId)}/report`,
      },
      orgId
    );
  },

  /** `GET /audience/imports/:jobId/report.pdf` - the same report as a PDF blob. */
  async downloadImportReportPdf(jobId: string, orgId?: string) {
    return requestBlob(
      `/audience/imports/${encodeURIComponent(jobId)}/report.pdf`,
      orgId
    );
  },

  async downloadImportRejected(jobId: string, orgId?: string) {
    return requestBlob(
      `/audience/imports/${encodeURIComponent(jobId)}/rejected.csv`,
      orgId
    );
  },

  // Addresses that were ALREADY suppressed before this import and so were kept
  // out of it (distinct from rejected.csv, which is newly-suppressed bad rows).
  async downloadImportSuppressed(jobId: string, orgId?: string) {
    return requestBlob(
      `/audience/imports/${encodeURIComponent(jobId)}/suppressed.csv`,
      orgId
    );
  },
};
