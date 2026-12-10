/**
 * Connector catalog domain types (v2.7). UI/domain types, not wire contracts -
 * the catalog is static data (see ../data/sources.ts), not a backend response.
 *
 * Organising rule for the whole screen: data is what comes IN (sources), and the
 * sending channels are what goes OUT. Identity is the join key: without a
 * wallet-to-person link, product events and on-chain events are two datasets
 * about the same person with no way to become one record.
 */

export type SourceKind = "wallet-auth" | "file" | "pipe" | "chain" | "product";

/** Connector lifecycle: already connected, connectable now, or on the roadmap. */
export type SourceStatus = "connected" | "available" | "soon";

/**
 * How fresh the data is, which is not a preference: a nightly export cannot fire
 * a Loop the moment someone acts, and the UI says so at connect time.
 * `on-connect` is a vendor with no user API: a wallet arrives only when it
 * connects in the customer's app with our SDK installed.
 */
export type Freshness = "live" | "scheduled" | "one-off" | "on-connect";

/** Copy for one freshness level: its label and what it can do. */
export interface FreshnessMeta {
  label: string;
  can: string;
}

/** What a source contributes to the join - the thing that decides whether it is
 *  worth connecting at all. */
export type Lane = "identity" | "product" | "chain" | "list";

/** Semantic icon key per source kind; the UI maps it to a Heroicon so the data
 *  layer stays free of React. */
export type SourceKindIcon =
  | "fingerprint"
  | "network"
  | "clipboard-list"
  | "square-mouse-pointer"
  | "arrow-left-right";

export interface SourceKindMeta {
  id: SourceKind;
  label: string;
  desc: string;
  icon: SourceKindIcon;
}

export interface DataSource {
  id: string;
  name: string;
  kind: SourceKind;
  status: SourceStatus;
  freshness: Freshness;
  lane: Lane;
  /** What it actually gives us: the reason to connect it, in one line. */
  gives: string;
  /** Alternative spellings people type when searching. */
  aka?: string[];
  /** The vendor's own domain, which is where its icon comes from. Absent for
   *  anything we build ourselves (those use the product's own mark). */
  domain?: string;
  /** Who wrote the integration. A connector we maintain and one the vendor
   *  maintains fail differently, so it is stated per source. */
  by?: string;
  /** Longer than `gives`: what the detail page leads with. */
  about?: string;
  /** What actually happens once it is connected, as steps rather than prose. */
  how?: string[];
  /** What the person has to do at their end, for whoever does the integration. */
  configure?: string;
}

/**
 * A wallet-auth vendor with no server API that lists users and no signup
 * webhooks (Reown, Web3Auth, Magic): the only way in is our SDK, called with
 * the address the vendor's client hands over after connect.
 */
export interface SdkCaptureGuide {
  /** The vendor's own client call that yields the address, named in copy. */
  hook: string;
  /** A paste-ready snippet: the vendor hook, then `os.start(address)`. */
  snippet: string;
}

/**
 * Coming from another tool. Connecting a source and migrating off a tool are
 * different jobs: a source is something you add, a migration is something you
 * leave. So each migration states what comes across and what does not.
 */
/** How migration tools group in the Migrate tab's filter. */
export type MigrationCategory = "email" | "lifecycle" | "crm" | "web3" | "file";

export interface Migration {
  id: string;
  name: string;
  /** Other names people search for it by, such as a name it had before. */
  aka?: string[];
  /** Which kind of tool this is, for the category filter. */
  category: MigrationCategory;
  /** The vendor's own domain, which is where its icon comes from. */
  domain?: string;
  /** What actually comes across. Named per tool because it genuinely differs. */
  brings: string;
  /** What does not, stated rather than discovered. */
  leaves?: string;
  /**
   * For a tool with no importer whose export is not a plain CSV: what the
   * card says, how to get the file, and the button that goes to the import.
   */
  fileExport?: MigrationFileExport;
}

export interface MigrationFileExport {
  /** Card footer, in place of the generic "Comes in as a CSV export". */
  label: string;
  /** How to get the export and what to upload. */
  guide: string;
  /** The button that opens the import. */
  action: string;
}
