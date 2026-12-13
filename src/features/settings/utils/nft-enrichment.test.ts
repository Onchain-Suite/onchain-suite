import { describe, expect, it } from "vitest";

import {
  describeNftAutoDetect,
  describeNftEnrichmentSet,
  describeNftEnrichmentStatus,
} from "./nft-enrichment";

describe("describeNftEnrichmentStatus", () => {
  it("follows the platform default for null", () => {
    expect(describeNftEnrichmentStatus(null)).toBe(
      "Following the platform default."
    );
  });

  it("says on for true and off for false", () => {
    expect(describeNftEnrichmentStatus(true)).toMatch(/^On for this/);
    expect(describeNftEnrichmentStatus(false)).toMatch(/^Off for this/);
  });

  // Changed on purpose (was: "reads as off while the setting is still
  // loading"): an unknown setting has no sentence, it never claims Off.
  it("has no sentence while the setting is unknown", () => {
    expect(describeNftEnrichmentStatus(undefined)).toBeUndefined();
  });
});

describe("describeNftEnrichmentSet", () => {
  it("describes both outcomes", () => {
    expect(describeNftEnrichmentSet(true)).toMatch(/^NFT enrichment on/);
    expect(describeNftEnrichmentSet(false)).toMatch(/^NFT enrichment off/);
  });
});

describe("describeNftAutoDetect", () => {
  it("announces an enabled standard", () => {
    expect(
      describeNftAutoDetect({
        changed: true,
        nftStandardFound: "erc1155",
        contractsScanned: 4,
      })
    ).toEqual({
      tone: "success",
      message: "Found a ERC1155 contract - NFT enrichment enabled.",
    });
  });

  it.each([null, undefined])(
    "never prints %s when it changed without a standard",
    (standard) => {
      const { message } = describeNftAutoDetect({
        changed: true,
        nftStandardFound: standard as never,
        contractsScanned: 1,
      });
      expect(message).toBe("Found a contract - NFT enrichment enabled.");
    }
  );

  it("says the existing setting was kept when nothing changed", () => {
    expect(
      describeNftAutoDetect({
        changed: false,
        nftStandardFound: "erc721",
        contractsScanned: 2,
      })
    ).toEqual({
      tone: "success",
      message: "Found a ERC721 contract; your existing setting was kept.",
    });
  });

  it("pluralises the scan count, keeping a real 0", () => {
    const scan = (contractsScanned: number) =>
      describeNftAutoDetect({
        changed: false,
        nftStandardFound: null,
        contractsScanned,
      });
    expect(scan(1)).toEqual({
      tone: "info",
      message: "Scanned 1 contract - no ERC-1155/721 (vault) token found.",
    });
    expect(scan(3).message).toContain("Scanned 3 contracts");
    expect(scan(0).message).toContain("Scanned 0 contracts");
  });

  it("does not throw when changed is true but no standard came back", () => {
    expect(() =>
      describeNftAutoDetect({
        changed: true,
        nftStandardFound: null,
        contractsScanned: 1,
      })
    ).not.toThrow();
  });
});
