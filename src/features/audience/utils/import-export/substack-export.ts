import {
  listZipEntries,
  readZipEntry,
  type ZipEntry,
  ZipEntryTooLargeError,
  ZipReadError,
} from "./zip-reader";

/*
 * Substack has no subscriber API. Its dashboard export (Settings, Exports) is
 * a ZIP holding the subscriber list, `email_list.<publication>.csv`, next to
 * `posts.csv`, the post bodies and other files. These helpers find that list
 * so the ZIP can be uploaded as Substack gives it.
 */

export const isZipFile = (fileName: string): boolean =>
  fileName.toLowerCase().endsWith(".zip");

const baseName = (path: string): string => path.split("/").pop() ?? path;

/** macOS resource forks and folders are not files anyone exported. */
const isRealFile = (e: ZipEntry): boolean =>
  !e.name.endsWith("/") &&
  !e.name.startsWith("__MACOSX/") &&
  !baseName(e.name).startsWith("._");

const SUBSCRIBER_LIST = /^email_list(\..+)?\.csv$/i;

/** Up to `max` names, then "and N more". */
function listNames(names: string[], max = 4): string {
  if (names.length <= max) return names.join(", ");
  return `${names.slice(0, max).join(", ")} and ${names.length - max} more`;
}

/**
 * The subscriber list among a Substack export's entries. Several CSVs are
 * normal (posts.csv is always there), so only an `email_list…csv` counts;
 * with none, the error says what the ZIP did hold.
 */
export function pickSubscriberCsv(entries: ZipEntry[]): ZipEntry {
  const files = entries.filter(isRealFile);
  const lists = files.filter((e) => SUBSCRIBER_LIST.test(baseName(e.name)));
  // A nested copy (a re-zipped folder) is fine; the shallowest one wins.
  lists.sort((a, b) => a.name.split("/").length - b.name.split("/").length);
  const [list] = lists;
  if (list) return list;

  const found = files.map((e) => baseName(e.name));
  throw new ZipReadError(
    found.length === 0
      ? "This ZIP is empty. Export your subscribers from Substack (Settings, Exports) and upload the ZIP it gives you"
      : `No subscriber list in this ZIP. Substack names it email_list.<publication>.csv; this ZIP has ${listNames(found)}`
  );
}

export interface SubstackCsvOptions {
  /** The upload limit, applied to the extracted CSV. */
  maxBytes: number;
}

/**
 * The subscriber CSV inside a Substack export ZIP, as a File the CSV import
 * takes like any other. Throws a `ZipReadError` whose message can be shown
 * as is: not a ZIP, ZIP64, encrypted, no subscriber list, or over the limit.
 */
export async function extractSubstackSubscriberCsv(
  zip: Blob,
  { maxBytes }: SubstackCsvOptions
): Promise<File> {
  const entry = pickSubscriberCsv(await listZipEntries(zip));
  const name = baseName(entry.name);
  try {
    const bytes = await readZipEntry(zip, entry, maxBytes);
    return new File([bytes], name, { type: "text/csv" });
  } catch (e) {
    if (e instanceof ZipEntryTooLargeError) {
      throw new ZipReadError(
        `${name} is over ${Math.round(maxBytes / (1024 * 1024))}MB once unzipped. Split your subscribers into smaller CSV files (each under that) and import them one at a time`
      );
    }
    throw e;
  }
}
