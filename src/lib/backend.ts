/** Server-side backend connection settings, shared by proxy-adjacent routes. */

const pickNonEmpty = (...values: Array<string | undefined>) =>
  values.find((v) => typeof v === "string" && v.trim().length > 0);

export const getBackendBaseUrl = () => {
  const devDefault = "http://127.0.0.1:3333/api/v1";
  const prodDefault = "https://api.onchainsuite.com/api/v1";
  const backendUrl = pickNonEmpty(
    process.env.BACKEND_URL,
    process.env.NEXT_PUBLIC_BACKEND_URL,
    process.env.NODE_ENV === "production" ? prodDefault : devDefault
  );
  return (backendUrl as string).replace(/\/$/, "");
};

/**
 * The server's own API key for the backend. Server-only: a NEXT_PUBLIC_* key
 * would be inlined into the browser bundle, so there is no public fallback.
 */
export const getBackendApiKey = () => pickNonEmpty(process.env.BACKEND_API_KEY);

/**
 * Sets the server's API key on an upstream request, replacing any x-api-key
 * the browser sent: proxies copy the incoming headers, and the key is the
 * server's credential, never the client's.
 */
export const setServerApiKey = (headers: Headers) => {
  headers.delete("x-api-key");
  const apiKey = getBackendApiKey();
  if (apiKey) headers.set("x-api-key", apiKey);
};
