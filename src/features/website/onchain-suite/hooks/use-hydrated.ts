import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;

/**
 * False on the server and during hydration, true once the page is live in the
 * browser. Content rendered only when this is true never reaches the server
 * HTML, so crawlers and AI fetchers that do not run JavaScript cannot read it
 * (TE-06: keep the homepage's illustrative demo figures out of crawled text).
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, onClient, onServer);
}
