import { request } from "./campaigns-request";
import type {
  CampaignContentMetadata,
  CampaignEditorContent,
  CampaignEditorSession,
  CampaignRenderRequest,
  CampaignRenderResponse,
  CampaignScheduleSettings,
  CampaignSendTestRequest,
  CampaignSendTestResult,
  CampaignTemplateSelection,
} from "./contracts";

export const campaignsContentService = {
  updateContent(id: string, body: CampaignContentMetadata, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/content`, data: body },
      orgId
    );
  },

  getContent(id: string, orgId?: string) {
    return request<CampaignContentMetadata>(
      { method: "GET", url: `/campaigns/${id}/content` },
      orgId
    );
  },

  setTemplate(id: string, body: CampaignTemplateSelection, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/template`, data: body },
      orgId
    );
  },

  getEditorSession(id: string, orgId?: string) {
    return request<CampaignEditorSession>(
      { method: "GET", url: `/campaigns/${id}/editor-session` },
      orgId
    );
  },

  editorSaved(id: string, body: CampaignEditorContent, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "POST", url: `/campaigns/${id}/editor/saved`, data: body },
      orgId
    );
  },

  getEditorContent(id: string, orgId?: string) {
    return request<CampaignEditorContent>(
      { method: "GET", url: `/campaigns/${id}/editor/content` },
      orgId
    );
  },

  getEmailContent(id: string, orgId?: string) {
    return request<CampaignRenderResponse>(
      { method: "GET", url: `/campaigns/${id}/email` },
      orgId
    );
  },

  saveEmailContent(id: string, body: CampaignRenderRequest, orgId?: string) {
    return request<CampaignRenderResponse & { success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/email`, data: body },
      orgId
    );
  },

  preview(id: string, body?: CampaignRenderRequest, orgId?: string) {
    return request<CampaignRenderResponse>(
      { method: "POST", url: `/campaigns/${id}/preview`, data: body },
      orgId
    );
  },

  sendTest(id: string, body: CampaignSendTestRequest, orgId?: string) {
    return request<CampaignSendTestResult>(
      { method: "POST", url: `/campaigns/${id}/send-test`, data: body },
      orgId
    );
  },

  updateSchedule(id: string, body: CampaignScheduleSettings, orgId?: string) {
    return request<{ success?: boolean }>(
      { method: "PUT", url: `/campaigns/${id}/schedule`, data: body },
      orgId
    );
  },

  getSchedule(id: string, orgId?: string) {
    return request<CampaignScheduleSettings>(
      { method: "GET", url: `/campaigns/${id}/schedule` },
      orgId
    );
  },
};
