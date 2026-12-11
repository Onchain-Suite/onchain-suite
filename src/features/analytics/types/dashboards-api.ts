import type {
  CreateDashboardBody,
  Dashboard,
  DashboardList,
  PublicDashboardView,
  PublishedLink,
  PublishPayload,
  UpdateDashboardBody,
} from "../contracts";

/** Dashboards saved to the account, their share links, and the public read. */
export interface DashboardsApi {
  list(): Promise<DashboardList>;
  get(id: string): Promise<Dashboard | null>;
  create(body: CreateDashboardBody): Promise<Dashboard>;
  update(id: string, body: UpdateDashboardBody): Promise<Dashboard>;
  duplicate(id: string): Promise<Dashboard>;
  remove(id: string): Promise<void>;
  links(id: string): Promise<PublishedLink[]>;
  /** Every live link in the workspace (the Getting started checklist). */
  allLinks(): Promise<PublishedLink[]>;
  /** `payload` carries the specs + period to publish. */
  publish(
    id: string,
    title: string,
    payload?: PublishPayload
  ): Promise<PublishedLink>;
  revoke(token: string): Promise<void>;
  /** A published dashboard's name, branding and charts, as its link shows them. */
  published(token: string): Promise<PublicDashboardView | null>;
  /** Record an anonymous view of a published link. */
  recordView(token: string): Promise<void>;
}
