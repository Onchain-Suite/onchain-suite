import { isJsonObject } from "@/lib/utils";

export interface InAppProxyRequestParams {
  url: string;
  method: "GET" | "POST" | "DELETE";
  orgId: string;
  body?: unknown;
}

/** Calls the Next proxy for the in-app integration (carries `x-org-id`). */
export const inAppProxyRequest = async ({
  url,
  method,
  orgId,
  body,
}: InAppProxyRequestParams): Promise<unknown> => {
  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-org-id": orgId,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data: unknown = await res.json().catch(async () => {
    try {
      const text = await res.text();
      return text ? { message: text } : null;
    } catch {
      return null;
    }
  });
  if (!res.ok) {
    const message =
      isJsonObject(data) && typeof data.message === "string"
        ? data.message
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
};
