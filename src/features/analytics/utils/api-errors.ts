import { isAxiosError } from "axios";

import { isJsonObject } from "@/lib/utils";

interface ApiFailure {
  status: number | null;
  code: string | null;
  limitKey: string | null;
  message: string | null;
}

const str = (v: unknown): string | null =>
  typeof v === "string" && v ? v : null;

/** The parts of a failed API call the dashboards screens react to. */
export function readApiFailure(error: unknown): ApiFailure {
  if (!isAxiosError(error)) {
    return { status: null, code: null, limitKey: null, message: null };
  }
  const data: unknown = error.response?.data;
  const body = isJsonObject(data) ? data : {};
  // The server nests its detail under `error` in some paths.
  const detail = isJsonObject(body.error) ? body.error : body;
  return {
    status: error.response?.status ?? null,
    code: str(detail.code),
    limitKey: str(detail.limitKey),
    message: str(detail.message) ?? str(body.message),
  };
}

/** 402: the workspace has used all its custom dashboards. */
export const isDashboardLimitError = (error: unknown): boolean => {
  const f = readApiFailure(error);
  return (
    f.status === 402 &&
    (f.limitKey ?? "customDashboards") === "customDashboards"
  );
};

/** 403: the dashboard is read-only because it is over the plan's limit. */
export const isDashboardLockedError = (error: unknown): boolean => {
  const f = readApiFailure(error);
  return f.status === 403 && f.code === "DASHBOARD_LOCKED";
};
