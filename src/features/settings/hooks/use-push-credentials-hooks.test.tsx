import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { usePushCredentialsApnsForm } from "./use-push-credentials-apns-form";
import { usePushCredentialsFcmForm } from "./use-push-credentials-fcm-form";
import { usePushCredentialsFileText } from "./use-push-credentials-file-text";
import {
  useApnsSaveMutation,
  useFcmSaveMutation,
  useRemoveCredentialMutation,
} from "./use-push-credentials-mutations";
import type { PushCredential } from "@/settings/push-credentials.service";

const { toast, service } = vi.hoisted(() => ({
  toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
  service: { updateApns: vi.fn(), updateFcm: vi.fn(), remove: vi.fn() },
}));

vi.mock("sonner", () => ({ toast }));
vi.mock("@/settings/push-credentials.service", () => ({
  pushCredentialsService: service,
}));

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const cred = (over: Partial<PushCredential> = {}): PushCredential => ({
  provider: "apns",
  config: {} as PushCredential["config"],
  fingerprint: "fp",
  verified: true,
  verifiedAt: null,
  lastError: null,
  updatedAt: "",
  ...over,
});

let root: Root | null = null;
let container: HTMLElement | null = null;

function render<T>(useHook: () => T): { current: () => T } {
  let value!: T;
  const qc = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  function Probe() {
    value = useHook();
    return null;
  }
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: qc }, children);
  container = document.createElement("div");
  const mounted = createRoot(container);
  root = mounted;
  act(() => mounted.render(createElement(wrapper, null, createElement(Probe))));
  return { current: () => value };
}

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  act(() => root?.unmount());
  root = null;
});

describe("usePushCredentialsFileText", () => {
  it("ignores an undefined file", async () => {
    const h = render(() => usePushCredentialsFileText("boom"));
    await act(() => h.current().onFile(undefined));
    expect(h.current().text).toBe("");
    expect(h.current().fileName).toBeNull();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("loads text and name from a file", async () => {
    const h = render(() => usePushCredentialsFileText("boom"));
    await act(() => h.current().onFile(new File(["secret"], "k.p8")));
    expect(h.current().text).toBe("secret");
    expect(h.current().fileName).toBe("k.p8");
  });

  it("toasts the given message and keeps state on a read failure", async () => {
    class Failing {
      onerror: (() => void) | null = null;
      readAsText() {
        queueMicrotask(() => this.onerror?.());
      }
    }
    vi.stubGlobal("FileReader", Failing);
    const h = render(() => usePushCredentialsFileText("boom"));
    await act(() => h.current().onFile(new File(["x"], "k.p8")));
    vi.unstubAllGlobals();
    expect(toast.error).toHaveBeenCalledWith("boom");
    expect(h.current().text).toBe("");
    expect(h.current().fileName).toBeNull();
  });
});

describe("usePushCredentialsFcmForm", () => {
  const setup = () =>
    render(() =>
      usePushCredentialsFcmForm({
        orgId: "o1",
        onSaved: vi.fn(),
        onClose: vi.fn(),
      })
    );

  it("disables submit for empty and whitespace-only input", () => {
    const h = setup();
    expect(h.current().canSubmit).toBe(false);
    act(() => h.current().setJson("   \n"));
    expect(h.current().canSubmit).toBe(false);
  });

  it("toasts on invalid JSON and never calls the API", async () => {
    const h = setup();
    act(() => h.current().setJson("{nope"));
    await act(async () => h.current().submit());
    expect(toast.error).toHaveBeenCalledWith(
      "That isn't valid JSON. Upload the service-account file."
    );
    expect(service.updateFcm).not.toHaveBeenCalled();
  });

  it("toasts on a wrong key file (missing fields) and never calls the API", async () => {
    const h = setup();
    act(() => h.current().setJson('{"project_id":"p"}'));
    await act(async () => h.current().submit());
    expect(toast.error).toHaveBeenCalledWith(
      "That JSON is missing project_id / client_email / private_key."
    );
    act(() => h.current().setJson("null"));
    await act(async () => h.current().submit());
    expect(toast.error).toHaveBeenCalledTimes(2);
    expect(service.updateFcm).not.toHaveBeenCalled();
  });

  it("submits a valid account and surfaces an unverified result", async () => {
    service.updateFcm.mockResolvedValue(
      cred({ verified: false, lastError: "bad" })
    );
    const h = setup();
    const json = '{"project_id":"p","client_email":"e","private_key":"k"}';
    act(() => h.current().setJson(json));
    await act(async () => h.current().submit());
    expect(service.updateFcm).toHaveBeenCalledWith(JSON.parse(json), "o1");
    expect(h.current().result?.lastError).toBe("bad");
    expect(toast.warning).toHaveBeenCalled();
  });
});

describe("stale result and file clearing", () => {
  const FCM_JSON = '{"project_id":"p","client_email":"e","private_key":"k"}';

  it("fcm: a failed save clears the previous unverified result", async () => {
    service.updateFcm.mockResolvedValueOnce(
      cred({ verified: false, lastError: "bad" })
    );
    const h = render(() =>
      usePushCredentialsFcmForm({
        orgId: "o1",
        onSaved: vi.fn(),
        onClose: vi.fn(),
      })
    );
    act(() => h.current().setJson(FCM_JSON));
    await act(async () => h.current().submit());
    expect(h.current().result).not.toBeNull();
    service.updateFcm.mockRejectedValueOnce(new Error("500"));
    await act(async () => h.current().submit());
    expect(h.current().result).toBeNull();
    expect(toast.error).toHaveBeenCalledWith("500");
  });

  it("apns: a failed save clears the previous unverified result", async () => {
    service.updateApns.mockResolvedValueOnce(
      cred({ verified: false, lastError: "bad" })
    );
    const h = render(() =>
      usePushCredentialsApnsForm({
        existing: null,
        orgId: "o1",
        onSaved: vi.fn(),
        onClose: vi.fn(),
      })
    );
    act(() => {
      h.current().onKeyText("-----BEGIN PRIVATE KEY-----\nabc");
      h.current().setKeyId("ABC1234567");
      h.current().setTeamId("DEF8901234");
      h.current().setBundleId("com.example.app");
    });
    await act(async () => h.current().submit());
    expect(h.current().result).not.toBeNull();
    service.updateApns.mockRejectedValueOnce(new Error("403"));
    await act(async () => h.current().submit());
    expect(h.current().result).toBeNull();
    expect(toast.error).toHaveBeenCalledWith("403");
  });

  it("fcm: clearFile drops the loaded file and returns to paste mode", async () => {
    const h = render(() =>
      usePushCredentialsFcmForm({
        orgId: "o1",
        onSaved: vi.fn(),
        onClose: vi.fn(),
      })
    );
    await act(() => h.current().onFile(new File([FCM_JSON], "sa.json")));
    expect(h.current().fileName).toBe("sa.json");
    expect(h.current().canSubmit).toBe(true);
    act(() => h.current().clearFile());
    expect(h.current().fileName).toBeNull();
    expect(h.current().json).toBe("");
    expect(h.current().canSubmit).toBe(false);
  });
});

describe("save and remove mutations", () => {
  const handlers = () => ({
    orgId: "o1",
    onSaved: vi.fn(),
    onResult: vi.fn(),
    onClose: vi.fn(),
  });

  it("apns: unverified result warns and keeps the dialog open", async () => {
    service.updateApns.mockResolvedValue(cred({ verified: false }));
    const hs = handlers();
    const h = render(() => useApnsSaveMutation(hs));
    await act(async () => h.current().mutate({} as never));
    expect(hs.onSaved).toHaveBeenCalled();
    expect(hs.onResult).toHaveBeenCalled();
    expect(hs.onClose).not.toHaveBeenCalled();
    expect(toast.warning).toHaveBeenCalled();
  });

  it("apns: verified result closes", async () => {
    service.updateApns.mockResolvedValue(cred());
    const hs = handlers();
    const h = render(() => useApnsSaveMutation(hs));
    await act(async () => h.current().mutate({} as never));
    expect(hs.onClose).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("iOS push connected.");
  });

  it("apns/fcm: API error toasts its message, or a fallback for non-Errors", async () => {
    service.updateApns.mockRejectedValue(new Error("403 forbidden"));
    service.updateFcm.mockRejectedValue("weird");
    const hs = handlers();
    const a = render(() => useApnsSaveMutation(hs));
    await act(async () => a.current().mutate({} as never));
    expect(toast.error).toHaveBeenCalledWith("403 forbidden");
    const f = render(() => useFcmSaveMutation(hs));
    await act(async () => f.current().mutate({}));
    expect(toast.error).toHaveBeenLastCalledWith("Couldn't save the key.");
    expect(hs.onSaved).not.toHaveBeenCalled();
    expect(hs.onClose).not.toHaveBeenCalled();
  });

  it("remove: success closes, failure toasts and does not close", async () => {
    const onDone = vi.fn();
    const onClose = vi.fn();
    service.remove.mockResolvedValueOnce(undefined);
    const h = render(() =>
      useRemoveCredentialMutation({ orgId: "o1", onDone, onClose })
    );
    await act(async () => h.current().mutate("fcm"));
    expect(service.remove).toHaveBeenCalledWith("fcm", "o1");
    expect(onDone).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();

    onDone.mockClear();
    onClose.mockClear();
    service.remove.mockRejectedValueOnce(new Error("nope"));
    await act(async () => h.current().mutate("apns"));
    expect(toast.error).toHaveBeenCalledWith("nope");
    expect(onDone).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
