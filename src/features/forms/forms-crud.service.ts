import type {
  CaptureForm,
  CreateFormInput,
  UpdateFormInput,
} from "./contracts";
import { extractItems, request } from "./forms-http";

export const formsCrudService = {
  listForms(orgId?: string) {
    return request<unknown>({ method: "GET", url: "/forms" }, orgId).then((r) =>
      extractItems<CaptureForm>(r)
    );
  },

  getForm(id: string, orgId?: string) {
    return request<CaptureForm>({ method: "GET", url: `/forms/${id}` }, orgId);
  },

  createForm(body: CreateFormInput, orgId?: string) {
    return request<CaptureForm>(
      { method: "POST", url: "/forms", data: body },
      orgId
    );
  },

  updateForm(id: string, body: UpdateFormInput, orgId?: string) {
    return request<CaptureForm>(
      { method: "PATCH", url: `/forms/${id}`, data: body },
      orgId
    );
  },

  /** Connect the form to the API - auto-enables ZK encryption on captures. */
  connectForm(id: string, orgId?: string) {
    return request<CaptureForm>(
      { method: "POST", url: `/forms/${id}/connect` },
      orgId
    );
  },

  deleteForm(id: string, orgId?: string) {
    return request<{ deleted: boolean }>(
      { method: "DELETE", url: `/forms/${id}` },
      orgId
    );
  },
};
