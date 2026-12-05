/**
 * Backend contracts for the intelligence segments request shapes
 * (`docs/backend.md` intelligence section). Types only - no runtime code.
 */
import type { IntelligenceSearchParams } from "./query";

/** Query of `GET /intelligence/segments`. */
export interface IntelligenceSegmentListParams extends IntelligenceSearchParams {
  sort?: string;
}

/** Body of `POST /intelligence/segments`. */
export interface IntelligenceSegmentCreateBody {
  name: string;
  rules?: unknown;
  tags?: string[];
}

/** Body of `PUT /intelligence/segments/:segmentId`; every field is optional. */
export type IntelligenceSegmentUpdateBody =
  Partial<IntelligenceSegmentCreateBody>;

/** `POST /intelligence/segments` result. */
export interface IntelligenceSegmentCreated {
  segmentId: string;
  size?: number;
}

/** `POST /intelligence/segments/import-from-query` result. */
export interface IntelligenceSegmentImportResult extends IntelligenceSegmentCreated {
  emailMatch?: number;
  revenue?: number;
}

/** Body of `POST /intelligence/segments/import-from-query`. */
export interface IntelligenceSegmentImportBody {
  queryId: string;
  name: string;
}

/** Body of `POST /intelligence/query/segments/from-query`. */
export interface IntelligenceSegmentFromQueryBody extends IntelligenceSegmentImportBody {
  tags?: string[];
}

/** Body of `POST /intelligence/query/segments/from-wallets`. */
export interface IntelligenceSegmentFromWalletsBody {
  wallets: string[];
  name: string;
  tags?: string[];
}

/** Body of `POST /intelligence/query/campaign/from-query`. */
export interface IntelligenceCampaignFromQueryBody {
  queryId: string;
  subject?: string;
  templateId?: unknown;
}

export interface IntelligenceSegmentFromQueryResponse {
  segmentId: string;
  profileCount?: number;
  /** Contacts newly created while materializing the segment (wallet-first). */
  contactsCreated?: number;
}

export interface IntelligenceCampaignFromQueryResponse {
  campaignId: string;
}

export interface IntelligenceSchemaResponse {
  tables?: Array<Record<string, unknown>>;
  entities?: Array<Record<string, unknown>>;
  columns?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

export interface IntelligenceMetricsResponse {
  score?: number;
  segmentsCount?: number;
  revenuePotential?: number;
  [key: string]: unknown;
}

export interface IntelligenceSegment {
  id: string;
  name: string;
  /**
   * Derived member count (wallet-list length). `null` means the segment is
   * rule-based and lazily resolved on use; render "Resolved on use".
   */
  size?: number | null;
  /** Query this segment was created/imported from, when applicable. */
  sourceQueryId?: string | null;
  matchCount?: number;
  lastUsedAt?: string;
  updatedAt?: string;
  createdAt?: string;
  tags?: string[];
  rules?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface IntelligenceSegmentsListResponse {
  items: IntelligenceSegment[];
  total?: number;
  page?: number;
  limit?: number;
}

export interface IntelligenceSegmentsMetricsResponse {
  segmentsCount?: number;
  revenuePotential?: number;
  [key: string]: unknown;
}

export interface IntelligenceSegmentProfilesResponse {
  items: Array<Record<string, unknown>>;
  total?: number;
  page?: number;
  limit?: number;
}
