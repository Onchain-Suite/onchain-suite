import type { PublishedLink } from "../contracts";
import { type DashboardsState, makeId } from "./dashboards";

/** Published links over the saved state, for the in-browser store. Pure. */

export interface PublishResult {
  state: DashboardsState;
  link: PublishedLink;
}

export function publish(
  state: DashboardsState,
  dashboardId: string,
  title: string,
  origin: string,
  now = new Date().toISOString()
): PublishResult {
  const token = makeId("p");
  const link: PublishedLink = {
    token,
    dashboardId,
    title: title.trim() || "Dashboard",
    url: `${origin}/d/${token}`,
    createdAt: now,
  };
  return { state: { ...state, links: [...state.links, link] }, link };
}

export const revoke = (
  state: DashboardsState,
  token: string
): DashboardsState => ({
  ...state,
  links: state.links.filter((l) => l.token !== token),
});
