import { describe, expect, it } from "vitest";

import {
  extractSubstackSubscriberCsv,
  isZipFile,
  pickSubscriberCsv,
} from "./substack-export";
import type { ZipEntry } from "./zip-reader";
import { buildZip } from "@/audience/test/zip-fixture";

// The header of a real `email_list` export, and one subscriber.
const HEADER =
  "email,active_subscription,expiry,email_disabled,prefer_digests,created_at\n";
const ROW = "reader@example.com,false,,false,false,2024-03-01T10:00:00.000Z\n";
const SUBSCRIBERS = HEADER + ROW;

const entry = (name: string): ZipEntry => ({
  name,
  method: 8,
  compressedSize: 1,
  uncompressedSize: 1,
  encrypted: false,
  localHeaderOffset: 0,
});

describe("isZipFile", () => {
  it("goes by the extension, in any case", () => {
    expect(isZipFile("export.ZIP")).toBe(true);
    expect(isZipFile("email_list.acme.csv")).toBe(false);
  });
});

describe("pickSubscriberCsv", () => {
  it("picks the email_list CSV among several", () => {
    expect(
      pickSubscriberCsv([
        entry("posts.csv"),
        entry("posts/1.delivers.csv"),
        entry("email_list.acme.csv"),
      ]).name
    ).toBe("email_list.acme.csv");
  });

  it("finds it inside a folder and ignores macOS copies", () => {
    expect(
      pickSubscriberCsv([
        entry("__MACOSX/export/._email_list.acme.csv"),
        entry("export/email_list.acme.csv"),
      ]).name
    ).toBe("export/email_list.acme.csv");
  });

  it("names what the ZIP held when there is no subscriber list", () => {
    expect(() =>
      pickSubscriberCsv([
        entry("posts.csv"),
        entry("posts/"),
        entry("posts/1.html"),
      ])
    ).toThrow(
      "No subscriber list in this ZIP. Substack names it email_list.<publication>.csv; this ZIP has posts.csv, 1.html"
    );
    expect(() => pickSubscriberCsv([])).toThrow("This ZIP is empty");
  });

  it("shortens a long list of what was found", () => {
    const names = ["a", "b", "c", "d", "e", "f"].map((n) => entry(`${n}.csv`));
    expect(() => pickSubscriberCsv(names)).toThrow(
      "this ZIP has a.csv, b.csv, c.csv, d.csv and 2 more"
    );
  });
});

describe("extractSubstackSubscriberCsv", () => {
  it("returns the subscriber list as a CSV file named as in the ZIP", async () => {
    const zip = buildZip([
      { name: "posts.csv", content: "post_id,title\n1,Hello\n" },
      { name: "email_list.acme.csv", content: SUBSCRIBERS },
      { name: "posts/1.html", content: "<p>Hello</p>" },
    ]);
    const file = await extractSubstackSubscriberCsv(zip, { maxBytes: 1e6 });
    expect(file.name).toBe("email_list.acme.csv");
    expect(file.type).toBe("text/csv");
    expect(await file.text()).toBe(SUBSCRIBERS);
  });

  it("applies the upload limit to the extracted CSV, not the ZIP", async () => {
    // About 1.3MB of rows that deflate to a few KB.
    const big = HEADER + ROW.repeat(20_000);
    const zip = buildZip([{ name: "email_list.acme.csv", content: big }]);
    expect(zip.size).toBeLessThan(1024 * 1024);
    await expect(
      extractSubstackSubscriberCsv(zip, { maxBytes: 1024 * 1024 })
    ).rejects.toThrow("email_list.acme.csv is over 1MB once unzipped");
  });

  it("says why an encrypted or ZIP64 export cannot be read", async () => {
    await expect(
      extractSubstackSubscriberCsv(
        buildZip([
          {
            name: "email_list.acme.csv",
            content: SUBSCRIBERS,
            encrypted: true,
          },
        ]),
        { maxBytes: 1e6 }
      )
    ).rejects.toThrow("password protected");
    await expect(
      extractSubstackSubscriberCsv(
        buildZip([{ name: "email_list.acme.csv", content: SUBSCRIBERS }], {
          zip64: true,
        }),
        { maxBytes: 1e6 }
      )
    ).rejects.toThrow("ZIP64");
  });
});
