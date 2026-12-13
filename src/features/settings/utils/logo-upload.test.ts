import { AxiosError, type AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";

import { MAX_LOGO_FILE_SIZE } from "../constants/logo-upload";
import {
  buildBrandingPatch,
  extractUploadErrorMessage,
  isLogoFileTooLarge,
  mergeBrandingEnvelope,
  uploadPercent,
  validateLogoFileType,
  validateLogoSelection,
} from "./logo-upload";

const file = (name: string, size = 10) => ({ name, size });

describe("validateLogoFileType", () => {
  it.each(["a.svg", "a.PNG", "a.jpg", "a.jpeg", "x.y.SVG"])(
    "accepts %s as a logo",
    (name) => {
      expect(validateLogoFileType(file(name), "primary")).toBeNull();
      expect(validateLogoFileType(file(name), "dark")).toBeNull();
    }
  );

  it("sends ICO to the favicon slot only", () => {
    expect(validateLogoFileType(file("a.ico"), "primary")).toMatch(
      /only be used for the favicon/
    );
    expect(validateLogoFileType(file("a.ico"), "favicon")).toBeNull();
  });

  it("limits favicons to ICO or PNG", () => {
    expect(validateLogoFileType(file("a.png"), "favicon")).toBeNull();
    expect(validateLogoFileType(file("a.svg"), "favicon")).toBe(
      "Favicons must be an ICO or PNG file."
    );
  });

  it.each(["", "noextension", "trailingdot.", ".hidden", "a.gif", "a.pdf"])(
    "rejects %j",
    (name) => {
      expect(validateLogoFileType(file(name), "primary")).toBe(
        "Logos must be an SVG, PNG, or JPG file."
      );
      expect(validateLogoFileType(file(name), "favicon")).toBe(
        "Favicons must be an ICO or PNG file."
      );
    }
  );
});

describe("validateLogoSelection", () => {
  it("accepts a valid file at exactly the size limit", () => {
    const edge = file("a.png", MAX_LOGO_FILE_SIZE);
    expect(isLogoFileTooLarge(edge)).toBe(false);
    expect(validateLogoSelection(edge, "primary")).toBeNull();
  });

  it("rejects one byte over the limit", () => {
    const over = file("a.png", MAX_LOGO_FILE_SIZE + 1);
    expect(isLogoFileTooLarge(over)).toBe(true);
    expect(validateLogoSelection(over, "primary")).toBe(
      "File size exceeds 100MB limit"
    );
  });

  it("reports the type error before the size error", () => {
    expect(
      validateLogoSelection(file("a.gif", MAX_LOGO_FILE_SIZE + 1), "primary")
    ).toBe("Logos must be an SVG, PNG, or JPG file.");
  });
});

describe("buildBrandingPatch", () => {
  it.each([null, undefined, "x", 3, [], {}, { logoPreview: "nope" }])(
    "returns null when %j carries nothing usable",
    (payload) => {
      expect(buildBrandingPatch(payload, "primary")).toBeNull();
    }
  );

  it("maps the response url onto the slot for the upload type", () => {
    expect(buildBrandingPatch({ url: "/a.png" }, "primary")).toEqual({
      primaryLogoUrl: "/a.png",
    });
    expect(buildBrandingPatch({ url: "/a.png" }, "dark")).toEqual({
      darkLogoUrl: "/a.png",
    });
    expect(buildBrandingPatch({ url: "/a.ico" }, "favicon")).toEqual({
      faviconUrl: "/a.ico",
    });
  });

  it("falls back through the preview urls in order", () => {
    const preview = { primaryUrl: "", darkUrl: "/d.png", faviconUrl: "/f.png" };
    expect(buildBrandingPatch({ logoPreview: preview }, "dark")).toEqual({
      logoPreview: preview,
      darkLogoUrl: "/d.png",
    });
  });

  it("keeps logoPreview and logoVariants even without a url", () => {
    const variants = { sm: "/s.png" };
    expect(
      buildBrandingPatch({ logoVariants: variants, url: 42 }, "primary")
    ).toEqual({ logoVariants: variants });
  });
});

describe("mergeBrandingEnvelope", () => {
  it("merges into data and marks success", () => {
    expect(
      mergeBrandingEnvelope(
        { success: false, status: 500, data: { brandColor: "#123" } },
        { primaryLogoUrl: "/a.png" }
      )
    ).toEqual({
      success: true,
      status: 500,
      data: { brandColor: "#123", primaryLogoUrl: "/a.png" },
    });
  });

  it("starts from an empty envelope when the cache is empty", () => {
    expect(mergeBrandingEnvelope(undefined, { faviconUrl: "/f" })).toEqual({
      success: true,
      data: { faviconUrl: "/f" },
    });
  });

  it("ignores a malformed data field", () => {
    const current = { success: true, data: "oops" } as unknown as Parameters<
      typeof mergeBrandingEnvelope
    >[0];
    expect(mergeBrandingEnvelope(current, { a: 1 }).data).toEqual({ a: 1 });
  });
});

const axiosFailure = (data: unknown) =>
  new AxiosError("boom", "ERR_BAD_REQUEST", undefined, undefined, {
    data,
    status: 400,
  } as AxiosResponse);

describe("extractUploadErrorMessage", () => {
  it("prefers a string error from the API body", () => {
    expect(extractUploadErrorMessage(axiosFailure({ error: "Too big" }))).toBe(
      "Too big"
    );
  });

  it("uses details when error is absent", () => {
    expect(
      extractUploadErrorMessage(axiosFailure({ details: "Bad file" }))
    ).toBe("Bad file");
  });

  it("reads a nested error message, else stringifies the object", () => {
    expect(
      extractUploadErrorMessage(axiosFailure({ error: { message: "Nested" } }))
    ).toBe("Nested");
    expect(
      extractUploadErrorMessage(axiosFailure({ error: { code: 7 } }))
    ).toBe('{"code":7}');
  });

  it("falls back to the Error message, then the generic message", () => {
    expect(extractUploadErrorMessage(axiosFailure(null))).toBe("boom");
    expect(extractUploadErrorMessage(new Error("offline"))).toBe("offline");
    expect(extractUploadErrorMessage("string")).toBe("Failed to upload logo");
    expect(extractUploadErrorMessage(null)).toBe("Failed to upload logo");
    expect(extractUploadErrorMessage(undefined)).toBe("Failed to upload logo");
  });
});

describe("uploadPercent", () => {
  it("rounds to a whole percent", () => {
    expect(uploadPercent(1, 3)).toBe(33);
    expect(uploadPercent(2, 3)).toBe(67);
    expect(uploadPercent(5, 5)).toBe(100);
    expect(uploadPercent(0, 5)).toBe(0);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "reads 0% for a total of %s, never NaN",
    (total) => {
      expect(uploadPercent(0, total)).toBe(0);
      expect(uploadPercent(10, total)).toBe(0);
    }
  );

  it("never goes past 100%", () => {
    expect(uploadPercent(6, 5)).toBe(100);
  });
});
