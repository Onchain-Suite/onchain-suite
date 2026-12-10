/**
 * A minimal ZIP reader for one job: list the entries of an archive and pull
 * one of them out, in the browser, without a dependency. It reads the central
 * directory from the end of the file and slices only the bytes it needs, so a
 * large export (posts, images) is never loaded whole. Deflated entries are
 * inflated with the platform `DecompressionStream("deflate-raw")`.
 *
 * Not supported, and refused with a clear message: ZIP64 archives, encrypted
 * entries, and compression other than stored or deflate.
 */

export class ZipReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ZipReadError";
  }
}

/** The entry inflates past the caller's limit; `limit` is in bytes. */
export class ZipEntryTooLargeError extends ZipReadError {
  constructor(
    readonly entryName: string,
    readonly limit: number
  ) {
    super(`${entryName} is larger than the upload limit`);
    this.name = "ZipEntryTooLargeError";
  }
}

export interface ZipEntry {
  /** Full path inside the archive, `/` separated. */
  name: string;
  /** 0 stored, 8 deflate. */
  method: number;
  compressedSize: number;
  uncompressedSize: number;
  encrypted: boolean;
  /** Where the entry's local header starts. */
  localHeaderOffset: number;
}

const EOCD_SIGNATURE = 0x06054b50;
const EOCD_MIN = 22;
const ZIP64_LOCATOR_SIGNATURE = 0x07064b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;
const MAX_COMMENT = 0xffff;
const U16_MAX = 0xffff;
const U32_MAX = 0xffffffff;

const NOT_A_ZIP = "This file is not a ZIP archive, or it is damaged";
const ZIP64 =
  "This ZIP uses the ZIP64 format, which cannot be read here. Unzip it and upload the CSV inside";

/** Bytes over a plain ArrayBuffer, so they are a valid `BlobPart`. */
export type Bytes = Uint8Array<ArrayBuffer>;

/** Bytes `[start, end)` of a blob, via `arrayBuffer` or a FileReader. */
async function readBytes(
  blob: Blob,
  start: number,
  end: number
): Promise<Bytes> {
  const part = blob.slice(start, end);
  if (typeof part.arrayBuffer === "function") {
    return new Uint8Array(await part.arrayBuffer());
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new ZipReadError("Could not read the file"));
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.readAsArrayBuffer(part);
  });
}

const view = (bytes: Uint8Array) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** Every entry in the archive's central directory, in stored order. */
export async function listZipEntries(blob: Blob): Promise<ZipEntry[]> {
  if (blob.size < EOCD_MIN) throw new ZipReadError(NOT_A_ZIP);
  const tailStart = Math.max(0, blob.size - EOCD_MIN - MAX_COMMENT);
  const tail = await readBytes(blob, tailStart, blob.size);
  const tv = view(tail);

  let eocd = -1;
  for (let i = tail.length - EOCD_MIN; i >= 0; i--) {
    if (tv.getUint32(i, true) === EOCD_SIGNATURE) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new ZipReadError(NOT_A_ZIP);
  if (eocd >= 20 && tv.getUint32(eocd - 20, true) === ZIP64_LOCATOR_SIGNATURE) {
    throw new ZipReadError(ZIP64);
  }

  const count = tv.getUint16(eocd + 10, true);
  const cdSize = tv.getUint32(eocd + 12, true);
  const cdOffset = tv.getUint32(eocd + 16, true);
  if (count === U16_MAX || cdSize === U32_MAX || cdOffset === U32_MAX) {
    throw new ZipReadError(ZIP64);
  }
  if (cdOffset + cdSize > blob.size) throw new ZipReadError(NOT_A_ZIP);

  const cd = await readBytes(blob, cdOffset, cdOffset + cdSize);
  const cv = view(cd);
  const names = new TextDecoder();
  const entries: ZipEntry[] = [];
  let p = 0;
  for (let i = 0; i < count; i++) {
    if (p + 46 > cd.length || cv.getUint32(p, true) !== CENTRAL_SIGNATURE) {
      throw new ZipReadError(NOT_A_ZIP);
    }
    const nameLength = cv.getUint16(p + 28, true);
    const extraLength = cv.getUint16(p + 30, true);
    const commentLength = cv.getUint16(p + 32, true);
    const entry: ZipEntry = {
      name: names.decode(cd.subarray(p + 46, p + 46 + nameLength)),
      method: cv.getUint16(p + 10, true),
      compressedSize: cv.getUint32(p + 20, true),
      uncompressedSize: cv.getUint32(p + 24, true),
      encrypted: (cv.getUint16(p + 8, true) & 0x1) === 1,
      localHeaderOffset: cv.getUint32(p + 42, true),
    };
    if (
      entry.compressedSize === U32_MAX ||
      entry.uncompressedSize === U32_MAX ||
      entry.localHeaderOffset === U32_MAX
    ) {
      throw new ZipReadError(ZIP64);
    }
    entries.push(entry);
    p += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

/** Concatenate a stream's chunks, failing once more than `maxBytes` arrive. */
async function collect(
  stream: ReadableStream<Bytes>,
  maxBytes: number,
  tooLarge: () => ZipEntryTooLargeError
): Promise<Bytes> {
  const reader = stream.getReader();
  const chunks: Bytes[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw tooLarge();
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.byteLength;
  }
  return out;
}

/**
 * One entry's uncompressed bytes. Throws `ZipEntryTooLargeError` past
 * `maxBytes`, checked against the declared size first and again while
 * inflating, so a header that lies about its size cannot get past it.
 */
export async function readZipEntry(
  blob: Blob,
  entry: ZipEntry,
  maxBytes: number
): Promise<Bytes> {
  const tooLarge = () => new ZipEntryTooLargeError(entry.name, maxBytes);
  if (entry.encrypted) {
    throw new ZipReadError(
      `${entry.name} is password protected in this ZIP. Export it again without a password`
    );
  }
  if (entry.method !== 0 && entry.method !== 8) {
    throw new ZipReadError(
      `${entry.name} uses a compression this upload cannot read. Unzip it and upload the CSV inside`
    );
  }
  if (entry.uncompressedSize > maxBytes) throw tooLarge();

  const local = await readBytes(
    blob,
    entry.localHeaderOffset,
    entry.localHeaderOffset + 30
  );
  const lv = view(local);
  if (local.length < 30 || lv.getUint32(0, true) !== LOCAL_SIGNATURE) {
    throw new ZipReadError(NOT_A_ZIP);
  }
  const start =
    entry.localHeaderOffset +
    30 +
    lv.getUint16(26, true) +
    lv.getUint16(28, true);
  const data = await readBytes(blob, start, start + entry.compressedSize);
  if (data.length < entry.compressedSize) throw new ZipReadError(NOT_A_ZIP);

  if (entry.method === 0) return data;
  if (typeof DecompressionStream === "undefined") {
    throw new ZipReadError(
      "This browser cannot unzip files. Unzip the export and upload the CSV inside"
    );
  }
  const source = new ReadableStream<BufferSource>({
    start(controller) {
      controller.enqueue(data);
      controller.close();
    },
  });
  try {
    return await collect(
      source.pipeThrough(new DecompressionStream("deflate-raw")),
      maxBytes,
      tooLarge
    );
  } catch (e) {
    if (e instanceof ZipReadError) throw e;
    throw new ZipReadError(NOT_A_ZIP);
  }
}
