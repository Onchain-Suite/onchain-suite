import { deflateRawSync } from "node:zlib";

/*
 * Test-only: builds small ZIP archives byte by byte, so the reader is tested
 * against the format itself rather than against another library's output.
 */

export interface FixtureEntry {
  name: string;
  content: string;
  /** Store instead of deflate. */
  stored?: boolean;
  /** Set the "encrypted" flag bit (the bytes stay plain). */
  encrypted?: boolean;
  /** Override the declared uncompressed size, to test a lying header. */
  declaredSize?: number;
}

const u16 = (n: number) => {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, n, true);
  return b;
};
const u32 = (n: number) => {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n, true);
  return b;
};

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

export interface FixtureOptions {
  /** Mark the archive as ZIP64 by writing 0xFFFF as the entry count. */
  zip64?: boolean;
}

export function buildZip(
  entries: FixtureEntry[],
  { zip64 = false }: FixtureOptions = {}
): Blob {
  const text = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const e of entries) {
    const name = text.encode(e.name);
    const raw = text.encode(e.content);
    const data = e.stored ? raw : new Uint8Array(deflateRawSync(raw));
    const method = e.stored ? 0 : 8;
    const flags = e.encrypted ? 1 : 0;
    const size = e.declaredSize ?? raw.length;
    const common = [
      u16(20),
      u16(flags),
      u16(method),
      u16(0),
      u16(0),
      u32(0), // CRC, not checked by the reader
      u32(data.length),
      u32(size),
      u16(name.length),
      u16(0),
    ];
    const local = concat([u32(0x04034b50), ...common, name, data]);
    centrals.push(
      concat([
        u32(0x02014b50),
        u16(20),
        ...common,
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(offset),
        name,
      ])
    );
    locals.push(local);
    offset += local.length;
  }
  const cd = concat(centrals);
  const eocd = concat([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(zip64 ? 0xffff : entries.length),
    u16(zip64 ? 0xffff : entries.length),
    u32(cd.length),
    u32(offset),
    u16(0),
  ]);
  return new Blob([concat([...locals, cd, eocd])], {
    type: "application/zip",
  });
}
