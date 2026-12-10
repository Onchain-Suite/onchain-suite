import { act, renderHook, waitFor } from "@testing-library/react";
import type React from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useImportFile } from "./use-import-file";
import { buildZip } from "@/audience/test/zip-fixture";

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), loading: vi.fn(() => "t1"), dismiss: vi.fn() },
}));

const SUBSCRIBERS =
  "email,active_subscription,expiry,email_disabled,prefer_digests,created_at\n" +
  "reader@example.com,false,,false,false,2024-03-01T10:00:00.000Z\n";

/** The file input's change event, as the picker sends it. */
const picked = (blob: Blob, name: string) =>
  ({
    target: { files: [new File([blob], name, { type: blob.type })] },
  }) as unknown as React.ChangeEvent<HTMLInputElement>;

function setup() {
  const onAccepted = vi.fn();
  const onReady = vi.fn();
  const onSubstackExport = vi.fn();
  const hook = renderHook(() =>
    useImportFile({ onAccepted, onReady, onSubstackExport })
  );
  return { hook, onAccepted, onReady, onSubstackExport };
}

describe("useImportFile with a Substack export ZIP", () => {
  beforeEach(() => vi.clearAllMocks());

  it("imports the subscriber CSV inside the ZIP", async () => {
    const { hook, onReady, onSubstackExport } = setup();
    const zip = buildZip([
      { name: "posts.csv", content: "post_id,title\n1,Hello\n" },
      { name: "email_list.acme.csv", content: SUBSCRIBERS },
    ]);

    act(() => hook.result.current.handleFileInput(picked(zip, "export.zip")));

    await waitFor(() =>
      expect(hook.result.current.uploadedFile?.name).toBe("email_list.acme.csv")
    );
    expect(hook.result.current.selectedImportFormat).toBe("csv");
    expect(onSubstackExport).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(onReady).toHaveBeenCalled());
    expect(hook.result.current.csvColumns.map((c) => c.header)).toContain(
      "email_disabled"
    );
  });

  it("says what the ZIP held when it has no subscriber list", async () => {
    const { hook, onAccepted } = setup();
    const zip = buildZip([{ name: "posts.csv", content: "post_id\n1\n" }]);

    act(() => hook.result.current.handleFileInput(picked(zip, "export.zip")));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("No subscriber list in this ZIP"),
        { id: "t1" }
      )
    );
    expect(onAccepted).not.toHaveBeenCalled();
    expect(hook.result.current.uploadedFile).toBeNull();
  });
});

describe("useImportFile preset columns", () => {
  beforeEach(() => vi.clearAllMocks());

  it("bumps columnsVersion per parsed file and clears preset-covered columns", async () => {
    const { hook } = setup();
    const csv = new Blob([SUBSCRIBERS], { type: "text/csv" });

    act(() => hook.result.current.handleFileInput(picked(csv, "subs.csv")));
    await waitFor(() => expect(hook.result.current.columnsVersion).toBe(1));
    const email = () =>
      hook.result.current.csvColumns.find((c) => c.header === "email");
    expect(email()?.mappedTo).toBe("email");

    act(() => hook.result.current.clearPresetColumns(new Set(["email"])));
    expect(email()?.mappedTo).toBe("");

    // A manual change afterwards sticks; the version only moves on a new file.
    act(() => hook.result.current.updateMapping(0, "email"));
    expect(email()?.mappedTo).toBe("email");
    expect(hook.result.current.columnsVersion).toBe(1);

    act(() => hook.result.current.handleFileInput(picked(csv, "subs.csv")));
    await waitFor(() => expect(hook.result.current.columnsVersion).toBe(2));
  });
});
