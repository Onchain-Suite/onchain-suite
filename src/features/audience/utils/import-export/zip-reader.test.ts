import { describe, expect, it } from "vitest";

import {
  listZipEntries,
  readZipEntry,
  type ZipEntry,
  ZipEntryTooLargeError,
  ZipReadError,
} from "./zip-reader";
import { buildZip } from "@/audience/test/zip-fixture";

const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

/** The archive's entries, failing the test when there are fewer than `n`. */
async function entriesOf(zip: Blob, n: number): Promise<ZipEntry[]> {
  const entries = await listZipEntries(zip);
  expect(entries.length).toBeGreaterThanOrEqual(n);
  return entries;
}

describe("listZipEntries", () => {
  it("lists every entry from the central directory", async () => {
    const zip = buildZip([
      { name: "posts.csv", content: "post_id,title\n1,Hello\n" },
      { name: "posts/1.html", content: "<p>Hello</p>", stored: true },
    ]);
    const entries = await listZipEntries(zip);
    expect(entries.map((e) => [e.name, e.method])).toEqual([
      ["posts.csv", 8],
      ["posts/1.html", 0],
    ]);
  });

  it("refuses a file that is not a ZIP", async () => {
    await expect(
      listZipEntries(new Blob(["email\na@b.co\n".repeat(10)]))
    ).rejects.toThrow("not a ZIP archive");
    await expect(listZipEntries(new Blob(["PK"]))).rejects.toBeInstanceOf(
      ZipReadError
    );
  });

  it("refuses ZIP64 by name", async () => {
    const zip = buildZip([{ name: "a.csv", content: "x" }], { zip64: true });
    await expect(listZipEntries(zip)).rejects.toThrow("ZIP64");
  });
});

describe("readZipEntry", () => {
  it("inflates a deflated entry and returns a stored one as is", async () => {
    const csv = "email,active_subscription\na@b.co,false\n".repeat(50);
    const zip = buildZip([
      { name: "email_list.acme.csv", content: csv },
      { name: "note.txt", content: "plain", stored: true },
    ]);
    const [deflated, stored] = await entriesOf(zip, 2);
    expect(decode(await readZipEntry(zip, deflated as ZipEntry, 1e6))).toBe(
      csv
    );
    expect(decode(await readZipEntry(zip, stored as ZipEntry, 1e6))).toBe(
      "plain"
    );
  });

  it("refuses an encrypted entry", async () => {
    const zip = buildZip([
      { name: "email_list.acme.csv", content: "x", encrypted: true },
    ]);
    const [entry] = await entriesOf(zip, 1);
    await expect(readZipEntry(zip, entry as ZipEntry, 1e6)).rejects.toThrow(
      "password protected"
    );
  });

  it("holds the size limit on the declared and the real size", async () => {
    const csv = `email\n${"someone@example.com\n".repeat(100)}`;
    const honest = buildZip([{ name: "a.csv", content: csv }]);
    const [entry] = await entriesOf(honest, 1);
    await expect(
      readZipEntry(honest, entry as ZipEntry, 100)
    ).rejects.toBeInstanceOf(ZipEntryTooLargeError);

    // A header that claims 10 bytes is still stopped while inflating.
    const lying = buildZip([{ name: "a.csv", content: csv, declaredSize: 10 }]);
    const [liar] = await entriesOf(lying, 1);
    await expect(
      readZipEntry(lying, liar as ZipEntry, 100)
    ).rejects.toBeInstanceOf(ZipEntryTooLargeError);
  });
});
