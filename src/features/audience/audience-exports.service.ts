import { request, requestBlob } from "./audience-request";
import type {
  AudienceExportJobCreated,
  AudienceExportJobStatus,
  AudienceJobCancelResult,
  CreateExportJobBody,
} from "./contracts";

export const audienceExportsService = {
  createExportJob(body: CreateExportJobBody, orgId?: string) {
    return request<AudienceExportJobCreated>(
      { method: "POST", url: "/audience/exports", data: body },
      orgId
    );
  },

  getExportJob(jobId: string, orgId?: string) {
    return request<AudienceExportJobStatus>(
      { method: "GET", url: `/audience/exports/${encodeURIComponent(jobId)}` },
      orgId
    );
  },

  cancelExportJob(jobId: string, orgId?: string) {
    return request<AudienceJobCancelResult>(
      {
        method: "POST",
        url: `/audience/exports/${encodeURIComponent(jobId)}/cancel`,
      },
      orgId
    );
  },

  async downloadExport(jobId: string, orgId?: string) {
    return requestBlob(
      `/audience/exports/${encodeURIComponent(jobId)}/download`,
      orgId
    );
  },
};
