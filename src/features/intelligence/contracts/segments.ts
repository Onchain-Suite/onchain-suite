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
