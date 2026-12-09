import type {
  CreateDashboardBody,
  Dashboard,
  DashboardSummary,
  PublicDashboardView,
  PublishedLink,
  PublishPayload,
  UpdateDashboardBody,
} from "../contracts";

/**
 * Custom dashboards, saved charts and published links.
 *
 * The backend endpoints are a DRAFT (migration/analytics-api-draft.md), so the app
 * runs on `localDashboardsApi`, which keeps everything in this browser. The
 * HTTP client below is written to the draft contract; set
 * `NEXT_PUBLIC_ANALYTICS_DASHBOARDS_API=1` once the backend ships it.
 */
export interface DashboardsApi {
  /** True while dashboards live in this browser only. */
  readonly local: boolean;
  list(): Promise<DashboardSummary[]>;
  get(id: string): Promise<Dashboard | null>;
  create(body: CreateDashboardBody): Promise<Dashboard>;
  update(id: string, body: UpdateDashboardBody): Promise<Dashboard>;
  duplicate(id: string): Promise<Dashboard>;
  remove(id: string): Promise<void>;
  links(id: string): Promise<PublishedLink[]>;
  /** Every live link in the workspace (the Getting started checklist). */
  allLinks(): Promise<PublishedLink[]>;
  /** `payload` carries the specs + period to publish (server mode only). */
  publish(
    id: string,
    title: string,
    payload?: PublishPayload
  ): Promise<PublishedLink>;
  revoke(token: string): Promise<void>;
  /** A published dashboard's name, branding and charts, as its link shows them. */
  published(token: string): Promise<PublicDashboardView | null>;
  /** Record an anonymous view of a published link (server mode only; else no-op). */
  recordView(token: string): Promise<void>;
}
