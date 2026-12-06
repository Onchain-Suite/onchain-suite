import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  OnchainTriggerFields,
  type OnchainTriggerFieldsProps,
} from "./onchain-trigger-fields";
import type { OnchainCatalogDefinition } from "@/automation/automation.service";
import { automationBuilderKeys } from "@/automation/automation-builder.queries";

const getContractEvents = vi.fn();
const submitContractInterface = vi.fn();
vi.mock("@/automation/automation.service", () => ({
  automationService: {
    getContractEvents: (...a: unknown[]) => getContractEvents(...a),
    submitContractInterface: (...a: unknown[]) => submitContractInterface(...a),
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const ADDR = "0xabc";
const evt = (value: string, topic0?: string) => ({
  value,
  label: value,
  topic0,
});

const render1 = (
  over: Partial<OnchainTriggerFieldsProps> = {},
  client = new QueryClient()
) => {
  const onChange = vi.fn();
  const props: OnchainTriggerFieldsProps = {
    nodeData: {},
    onChange,
    schemaType: "custom_event",
    hasImpliedEvent: false,
    contractCatalog: [],
    chainOptions: [
      { value: "eth-mainnet", label: "Ethereum" },
      { value: "base-mainnet", label: "Base" },
    ],
    eventOptions: [{ value: "Transfer", label: "Transfer" }],
    eventDefinitionByValue: new Map(),
    ...over,
  };
  const utils = render(
    <QueryClientProvider client={client}>
      <OnchainTriggerFields {...props} />
    </QueryClientProvider>
  );
  return { onChange, client, ...utils };
};

const withAddress = { contractAddress: ADDR };

beforeEach(() => {
  getContractEvents.mockReset();
  submitContractInterface.mockReset();
  getContractEvents.mockResolvedValue({ events: [], source: "live" });
});

describe("OnchainTriggerFields without a contract", () => {
  it("asks for a contract, disables the event picker and reads nothing", () => {
    render1();
    expect(
      screen.getByText(/Pick a saved contract or paste an address/)
    ).toBeTruthy();
    const event = screen.getByRole("button", {
      name: "Select a contract first",
    }) as HTMLButtonElement;
    expect(event.disabled).toBe(true);
    expect(getContractEvents).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: /Paste (ABI|IDL)/ })
    ).toBeNull();
  });

  it("hides the event picker for a preset until a contract is chosen", () => {
    render1({ hasImpliedEvent: true });
    expect(
      screen.getByText("Pick a contract to check this trigger can fire on it.")
    ).toBeTruthy();
    expect(screen.queryByText("Event")).toBeNull();
    expect(getContractEvents).not.toHaveBeenCalled();
  });

  it("does not show the amount field for other triggers", () => {
    render1();
    expect(screen.queryByText("Alert above")).toBeNull();
  });
});

describe("OnchainTriggerFields contract choice", () => {
  const catalog = [
    { address: "0x1", name: "USDC", chain: "eth-mainnet" },
    { address: "0x2", name: "Pool", chain: "base-mainnet" },
  ];

  it("lists saved contracts with their chain and emits the contract patch", () => {
    const { onChange } = render1({ contractCatalog: catalog });
    fireEvent.click(screen.getByRole("button", { name: "Select contract" }));
    expect(
      screen.getByRole("option", { name: /USDC\s*\(eth-mainnet\)/ })
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("option", { name: /Pool/ }));
    expect(onChange).toHaveBeenCalledWith({
      contract: "Pool",
      contractAddress: "0x2",
      chain: "base-mainnet",
    });
  });

  it("shows the saved contract as chosen from either stored key", () => {
    render1({
      contractCatalog: catalog,
      nodeData: { contract: "0x1" },
    });
    expect(screen.getByRole("button", { name: /USDC/ })).toBeTruthy();
  });

  it("emits a pasted address trimmed under both keys", () => {
    const { onChange } = render1();
    const input = screen.getByPlaceholderText(
      "…or paste a contract address (0x…)"
    );
    fireEvent.change(input, { target: { value: "  0xdead  " } });
    expect(onChange).toHaveBeenCalledWith({
      contractAddress: "0xdead",
      contract: "0xdead",
    });
  });

  it("shows the legacy contract in the paste box when contractAddress is unset", () => {
    render1({ nodeData: { contract: "0xlegacy" } });
    expect(
      (
        screen.getByPlaceholderText(
          "…or paste a contract address (0x…)"
        ) as HTMLInputElement
      ).value
    ).toBe("0xlegacy");
  });
});

describe("OnchainTriggerFields chain", () => {
  it("shows All chains when none is set and emits the picked chain", () => {
    const { onChange } = render1();
    fireEvent.click(screen.getByRole("button", { name: "All chains" }));
    fireEvent.click(screen.getByRole("option", { name: "Base" }));
    expect(onChange).toHaveBeenCalledWith({ chain: "base-mainnet" });
    expect(
      screen.getByText(
        "Restrict this trigger to one network, or leave on all chains."
      )
    ).toBeTruthy();
  });

  it("shows the stored chain's label", () => {
    render1({ nodeData: { chain: "base-mainnet" } });
    expect(screen.getByRole("button", { name: "Base" })).toBeTruthy();
  });
});

describe("OnchainTriggerFields event lookup", () => {
  it("reads the contract's events on the default chain for a free event", async () => {
    getContractEvents.mockResolvedValue({
      events: [evt("Swap"), evt("Mint")],
      source: "live",
    });
    render1({ nodeData: withAddress });
    await screen.findByText("Real events read from this contract.");
    expect(getContractEvents).toHaveBeenCalledWith(
      "eth-mainnet",
      ADDR,
      undefined,
      undefined
    );
    fireEvent.click(screen.getByRole("button", { name: "Select event" }));
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Swap",
      "Mint",
    ]);
  });

  it("uses the node's chain, and the legacy contract key as the address", async () => {
    render1({
      nodeData: { contract: "  0xlegacy ", chain: " base-mainnet " },
    });
    await waitFor(() => expect(getContractEvents).toHaveBeenCalled());
    expect(getContractEvents).toHaveBeenCalledWith(
      "base-mainnet",
      "0xlegacy",
      undefined,
      undefined
    );
  });

  it("passes the preset type for a preset", async () => {
    render1({
      nodeData: withAddress,
      hasImpliedEvent: true,
      schemaType: "large_transfer",
    });
    await waitFor(() => expect(getContractEvents).toHaveBeenCalled());
    expect(getContractEvents).toHaveBeenCalledWith(
      "eth-mainnet",
      ADDR,
      undefined,
      "large_transfer"
    );
  });

  it("shows loading while the events load", async () => {
    let release: (v: unknown) => void = () => undefined;
    getContractEvents.mockReturnValue(new Promise((r) => (release = r)));
    render1({ nodeData: withAddress });
    expect(
      await screen.findByRole("button", { name: "Loading events…" })
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Paste (ABI|IDL)/ })
    ).toBeNull();
    release({ events: [evt("Swap")], source: "live" });
    expect(
      await screen.findByRole("button", { name: "Select event" })
    ).toBeTruthy();
  });

  it("emits the plain event for one the catalog does not know", async () => {
    getContractEvents.mockResolvedValue({
      events: [evt("Swap")],
      source: "live",
    });
    const { onChange } = render1({ nodeData: withAddress });
    fireEvent.click(
      await screen.findByRole("button", { name: "Select event" })
    );
    fireEvent.click(screen.getByRole("option", { name: "Swap" }));
    expect(onChange).toHaveBeenCalledWith({ event: "Swap" });
  });

  it("adds the contract's own topic0 for a real event", async () => {
    getContractEvents.mockResolvedValue({
      events: [evt("Swap", "0xtopic")],
      source: "live",
    });
    const { onChange } = render1({ nodeData: withAddress });
    fireEvent.click(
      await screen.findByRole("button", { name: "Select event" })
    );
    fireEvent.click(screen.getByRole("option", { name: "Swap" }));
    expect(onChange).toHaveBeenCalledWith({ event: "Swap", topic0: "0xtopic" });
  });

  it("writes the catalog wire keys and lets the contract's topic0 win", async () => {
    const def: OnchainCatalogDefinition = {
      id: "evm.swap",
      label: "Swap",
      chainFamily: "evm",
      standard: "erc20",
      topic0: "0xcatalog",
      programIds: ["prog1", "prog2"],
      instructionNames: ["swap"],
    };
    getContractEvents.mockResolvedValue({
      events: [evt("Swap", "0xreal")],
      source: "live",
    });
    const { onChange } = render1({
      nodeData: withAddress,
      eventDefinitionByValue: new Map([["Swap", def]]),
    });
    fireEvent.click(
      await screen.findByRole("button", { name: "Select event" })
    );
    fireEvent.click(screen.getByRole("option", { name: "Swap" }));
    expect(onChange).toHaveBeenCalledWith({
      event: "Swap",
      goldrushEventId: "evm.swap",
      eventStandard: "erc20",
      chainFamily: "evm",
      topic0: "0xreal",
      programId: "prog1",
      instructionName: "swap",
    });
  });

  it("keeps the catalog topic0 when the contract's event has none", async () => {
    const def: OnchainCatalogDefinition = {
      id: "evm.swap",
      label: "Swap",
      chainFamily: "evm",
      topic0: "0xcatalog",
    };
    getContractEvents.mockResolvedValue({
      events: [evt("Swap")],
      source: "live",
    });
    const { onChange } = render1({
      nodeData: withAddress,
      eventDefinitionByValue: new Map([["Swap", def]]),
    });
    fireEvent.click(
      await screen.findByRole("button", { name: "Select event" })
    );
    fireEvent.click(screen.getByRole("option", { name: "Swap" }));
    expect(onChange).toHaveBeenCalledWith({
      event: "Swap",
      goldrushEventId: "evm.swap",
      eventStandard: undefined,
      chainFamily: "evm",
      topic0: "0xcatalog",
      programId: undefined,
      instructionName: undefined,
    });
  });

  it("shows the stored event as chosen", async () => {
    getContractEvents.mockResolvedValue({
      events: [evt("Swap")],
      source: "live",
    });
    render1({ nodeData: { ...withAddress, event: "Swap" } });
    expect(await screen.findByRole("button", { name: "Swap" })).toBeTruthy();
  });
});

describe("OnchainTriggerFields unreadable contracts", () => {
  it("says so when the read is unavailable and offers the ABI box", async () => {
    getContractEvents.mockResolvedValue({ events: [], source: "unavailable" });
    render1({ nodeData: withAddress });
    expect(
      await screen.findByText(/Couldn.t read this contract.s events right now/)
    ).toBeTruthy();
    expect(
      screen.getByText(/No events could be read from this contract/)
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Paste ABI" })).toBeTruthy();
    expect(
      screen.queryByText("Real events read from this contract.")
    ).toBeNull();
  });

  it("says resolution is unsupported for the chain", async () => {
    getContractEvents.mockResolvedValue({ events: [], source: "unsupported" });
    render1({ nodeData: withAddress });
    expect(
      await screen.findByText(
        /Event resolution isn.t available for this chain yet/
      )
    ).toBeTruthy();
  });

  it("treats a failed request as no events and offers the ABI box", async () => {
    getContractEvents.mockRejectedValue(new Error("down"));
    render1({ nodeData: withAddress });
    expect(
      await screen.findByRole("button", { name: "Paste ABI" })
    ).toBeTruthy();
    expect(
      screen.getByText(/No events could be read from this contract/)
    ).toBeTruthy();
    expect(
      screen.queryByText("Real events read from this contract.")
    ).toBeNull();
    expect(getContractEvents).toHaveBeenCalledTimes(1);
  });

  it("offers the IDL box on Solana", async () => {
    getContractEvents.mockResolvedValue({ events: [], source: "empty" });
    render1({ nodeData: { ...withAddress, chain: "solana-mainnet" } });
    expect(
      await screen.findByText(/Solana programs don.t publish an ABI/)
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Paste IDL" })).toBeTruthy();
  });

  it("offers a fuller list when events exist but the preset is unconfirmed", async () => {
    getContractEvents.mockResolvedValue({
      events: [evt("Swap")],
      source: "live",
      presetMatch: {
        triggerType: "t",
        status: "unconfirmed",
        expects: [],
        resolvedEvent: null,
        options: [],
        message: "Could not confirm.",
      },
    });
    render1({ nodeData: withAddress, hasImpliedEvent: true });
    expect(
      await screen.findByText(/Paste the ABI to name every event/)
    ).toBeTruthy();
  });

  it("offers the box when the source is empty even with events", async () => {
    getContractEvents.mockResolvedValue({
      events: [evt("Swap")],
      source: "empty",
    });
    render1({ nodeData: withAddress });
    expect(
      await screen.findByRole("button", { name: "Paste ABI" })
    ).toBeTruthy();
  });

  it("does not offer the box once the events are fully read", async () => {
    getContractEvents.mockResolvedValue({
      events: [evt("Swap")],
      source: "live",
    });
    render1({ nodeData: withAddress });
    await screen.findByText("Real events read from this contract.");
    expect(
      screen.queryByRole("button", { name: /Paste (ABI|IDL)/ })
    ).toBeNull();
  });
});

describe("OnchainTriggerFields preset status", () => {
  const preset = (status: string, extra: Record<string, unknown> = {}) => ({
    events: [evt("Transfer")],
    source: "live",
    presetMatch: {
      triggerType: "large_transfer",
      status,
      expects: ["Transfer"],
      resolvedEvent: null,
      options: [],
      message: `${status} message`,
      ...extra,
    },
  });
  const implied = { nodeData: withAddress, hasImpliedEvent: true };

  it("says it is checking while the lookup runs and hides the event picker", async () => {
    getContractEvents.mockReturnValue(new Promise(() => undefined));
    render1(implied);
    expect(
      await screen.findByText(/Checking which events this contract emits/)
    ).toBeTruthy();
    expect(screen.queryByText("Event")).toBeNull();
  });

  it("confirmed names the event and preselects it", async () => {
    getContractEvents.mockResolvedValue(
      preset("confirmed", { resolvedEvent: { name: "Transfer" } })
    );
    render1(implied);
    expect(await screen.findByText(/which this contract emits/)).toBeTruthy();
    expect(screen.getAllByText("Transfer").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Transfer" })).toBeTruthy();
  });

  it("a stored event wins over the resolved one", async () => {
    getContractEvents.mockResolvedValue({
      ...preset("confirmed", { resolvedEvent: { name: "Transfer" } }),
      events: [evt("Transfer"), evt("Approval")],
    });
    render1({ ...implied, nodeData: { ...withAddress, event: "Approval" } });
    expect(
      await screen.findByRole("button", { name: "Approval" })
    ).toBeTruthy();
  });

  it("mismatch shows the backend message", async () => {
    getContractEvents.mockResolvedValue(preset("mismatch"));
    render1(implied);
    expect(await screen.findByText("mismatch message")).toBeTruthy();
  });

  it("unconfirmed shows the backend message", async () => {
    getContractEvents.mockResolvedValue(preset("unconfirmed"));
    render1(implied);
    expect(await screen.findByText("unconfirmed message")).toBeTruthy();
  });

  it("without a preset answer falls back to the generic promise", async () => {
    getContractEvents.mockResolvedValue({
      events: [evt("Transfer")],
      source: "live",
    });
    render1(implied);
    expect(
      await screen.findByText(
        /it fires automatically on the matching on-chain activity/
      )
    ).toBeTruthy();
  });
});

describe("OnchainTriggerFields alternatives", () => {
  const mismatch = {
    triggerType: "t",
    status: "mismatch",
    expects: [],
    resolvedEvent: null,
    options: [],
    message: "m",
  };

  it("offers a saved contract that can fire it, switching chain too", async () => {
    getContractEvents.mockResolvedValue({
      events: [],
      source: "live",
      presetMatch: mismatch,
      suggestions: [
        {
          chain: "base-mainnet",
          address: "0xtoken",
          label: " Token ",
          event: "Transfer",
          reason: "The token emits it",
          sameChain: false,
        },
      ],
    });
    const { onChange } = render1({
      nodeData: withAddress,
      hasImpliedEvent: true,
    });
    expect(await screen.findByText("The token emits it")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Token/ }));
    expect(onChange).toHaveBeenCalledWith({
      contractAddress: "0xtoken",
      contract: "0xtoken",
      chain: "base-mainnet",
      event: "Transfer",
    });
  });

  it("falls back to the address for a blank label and leaves the chain when none", async () => {
    getContractEvents.mockResolvedValue({
      events: [],
      source: "live",
      presetMatch: mismatch,
      suggestions: [
        {
          chain: null,
          address: "0xtoken",
          label: "  ",
          event: "Transfer",
          reason: "why",
          sameChain: true,
        },
      ],
    });
    const { onChange } = render1({
      nodeData: withAddress,
      hasImpliedEvent: true,
    });
    const use = await screen.findByRole("button", { name: /0xtoken/ });
    fireEvent.click(use);
    expect(onChange).toHaveBeenCalledWith({
      contractAddress: "0xtoken",
      contract: "0xtoken",
      event: "Transfer",
    });
  });

  it("offers contracts found on chain only when nothing saved fits", async () => {
    getContractEvents.mockResolvedValue({
      events: [],
      source: "live",
      presetMatch: mismatch,
      discovered: [
        {
          address: "0xall",
          topic0: "t",
          transactions: 5,
          sampled: 5,
          consistency: 1,
        },
        {
          address: "0xsome",
          topic0: "t",
          transactions: 2,
          sampled: 5,
          consistency: 0.4,
        },
      ],
    });
    const { onChange } = render1({
      nodeData: withAddress,
      hasImpliedEvent: true,
    });
    expect(
      await screen.findByText(
        "Emitted it in all 5 recent transactions checked."
      )
    ).toBeTruthy();
    expect(
      screen.getByText("Emitted it in 2 of 5 recent transactions checked.")
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /0xsome/ }));
    expect(onChange).toHaveBeenCalledWith({
      contractAddress: "0xsome",
      contract: "0xsome",
    });
  });

  it("hides discovered contracts when a saved one is suggested", async () => {
    getContractEvents.mockResolvedValue({
      events: [],
      source: "live",
      presetMatch: mismatch,
      suggestions: [
        {
          chain: null,
          address: "0xs",
          event: "T",
          reason: "r",
          sameChain: true,
        },
      ],
      discovered: [
        {
          address: "0xd",
          topic0: "t",
          transactions: 1,
          sampled: 1,
          consistency: 1,
        },
      ],
    });
    render1({ nodeData: withAddress, hasImpliedEvent: true });
    await screen.findByText("r");
    expect(screen.queryByText(/0xd/)).toBeNull();
  });
});

describe("OnchainTriggerFields large transfer amount", () => {
  const stored = (base: string, decimals?: number) => ({
    filters: [{ path: "value", operator: "gte", value: base }],
    ...(decimals === undefined ? {} : { amountDecimals: decimals }),
  });
  const large = { schemaType: "large_transfer", hasImpliedEvent: true };

  it("shows the stored threshold in tokens", () => {
    render1({ ...large, nodeData: stored("1000000000000000000000") });
    expect(
      (screen.getByPlaceholderText("1000") as HTMLInputElement).value
    ).toBe("1000");
    expect(
      screen.getByText(/stored as 1000000000000000000000 base units/)
    ).toBeTruthy();
  });

  it("reads a gt operator as the stored threshold too", () => {
    render1({
      ...large,
      nodeData: {
        filters: [{ path: "value", operator: "gt", value: "5000000" }],
        amountDecimals: 6,
      },
    });
    expect(
      (screen.getByPlaceholderText("1000") as HTMLInputElement).value
    ).toBe("5");
  });

  it("ignores filters on other paths or operators", () => {
    render1({
      ...large,
      nodeData: {
        filters: [
          { path: "from", operator: "gte", value: "5" },
          { path: "value", operator: "exists" },
        ],
      },
    });
    expect(
      (screen.getByPlaceholderText("1000") as HTMLInputElement).value
    ).toBe("");
  });

  it("shows the stored threshold again when the node changes underneath", () => {
    const { rerender } = render1({
      ...large,
      nodeData: stored("1000000", 6),
    });
    const input = screen.getByPlaceholderText("1000") as HTMLInputElement;
    expect(input.value).toBe("1");
    fireEvent.change(input, { target: { value: "2." } });
    expect(input.value).toBe("2.");
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <OnchainTriggerFields
          {...({
            nodeData: stored("9000000", 6),
            onChange: vi.fn(),
            schemaType: "large_transfer",
            hasImpliedEvent: true,
            contractCatalog: [],
            chainOptions: [],
            eventOptions: [],
            eventDefinitionByValue: new Map(),
          } satisfies OnchainTriggerFieldsProps)}
        />
      </QueryClientProvider>
    );
    expect(
      (screen.getByPlaceholderText("1000") as HTMLInputElement).value
    ).toBe("9");
  });

  it("flags invalid stored decimals instead of reading them as 0, until one is picked", () => {
    const { onChange } = render1({
      ...large,
      nodeData: { ...stored("1000000000000000000000"), amountDecimals: "abc" },
    });
    const input = screen.getByPlaceholderText("1000") as HTMLInputElement;
    expect(input.value).toBe("");
    expect(input.disabled).toBe(true);
    expect(screen.getByRole("alert")).toHaveTextContent(/not valid/);
    expect(screen.getByRole("button", { name: /Pick decimals/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Pick decimals/ }));
    fireEvent.click(screen.getByRole("option", { name: /^6/ }));
    expect(onChange).toHaveBeenLastCalledWith({
      amountDecimals: 6,
      filters: [{ path: "value", operator: "exists" }],
    });
  });

  it("keeps a real stored 0 decimals as 0 with no error", () => {
    render1({ ...large, nodeData: { ...stored("5"), amountDecimals: 0 } });
    expect(
      (screen.getByPlaceholderText("1000") as HTMLInputElement).value
    ).toBe("5");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("starts empty with no stored threshold", () => {
    render1({ ...large, nodeData: {} });
    expect(
      (screen.getByPlaceholderText("1000") as HTMLInputElement).value
    ).toBe("");
    expect(
      screen.getByText(/The amount a transfer must reach to count/)
    ).toBeTruthy();
  });

  it("writes a gte filter in base units with the decimals", () => {
    const { onChange } = render1({ ...large, nodeData: stored("1", 6) });
    fireEvent.change(screen.getByPlaceholderText("1000"), {
      target: { value: "5" },
    });
    expect(onChange).toHaveBeenCalledWith({
      amountDecimals: 6,
      filters: [{ path: "value", operator: "gte", value: "5000000" }],
    });
  });

  it("defaults to 18 decimals", () => {
    const { onChange } = render1({ ...large, nodeData: {} });
    fireEvent.change(screen.getByPlaceholderText("1000"), {
      target: { value: "5" },
    });
    expect(onChange).toHaveBeenCalledWith({
      amountDecimals: 18,
      filters: [
        { path: "value", operator: "gte", value: "5000000000000000000" },
      ],
    });
  });

  it("keeps a real 0 decimals", () => {
    const { onChange } = render1({ ...large, nodeData: { amountDecimals: 0 } });
    fireEvent.change(screen.getByPlaceholderText("1000"), {
      target: { value: "5" },
    });
    expect(onChange).toHaveBeenCalledWith({
      amountDecimals: 0,
      filters: [{ path: "value", operator: "gte", value: "5" }],
    });
  });

  it("replaces an unusable amount with an exists filter, never a zero threshold", () => {
    const { onChange } = render1({ ...large, nodeData: stored("5000000", 6) });
    fireEvent.change(screen.getByPlaceholderText("1000"), {
      target: { value: "" },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      amountDecimals: 6,
      filters: [{ path: "value", operator: "exists" }],
    });
    fireEvent.change(screen.getByPlaceholderText("1000"), {
      target: { value: "1x" },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      amountDecimals: 6,
      filters: [{ path: "value", operator: "exists" }],
    });
  });

  it("recomputes the threshold when the decimals change", () => {
    const { onChange } = render1({
      ...large,
      nodeData: stored("1000000000000000000000"),
    });
    const amount = screen
      .getByPlaceholderText("1000")
      .closest("div") as HTMLElement;
    fireEvent.click(within(amount).getByRole("button", { name: /18/ }));
    fireEvent.click(screen.getByRole("option", { name: /^6: USDC/ }));
    expect(onChange).toHaveBeenCalledWith({
      amountDecimals: 6,
      filters: [{ path: "value", operator: "gte", value: "1000000000" }],
    });
  });
});

describe("OnchainTriggerFields Solana", () => {
  const sol = { chain: "solana-mainnet" };

  it("says a trigger is not available on Solana and hides the contract inputs", () => {
    render1({
      nodeData: sol,
      svm: { supported: false, reason: "No verified program." },
    });
    const status = screen.getByRole("status");
    expect(within(status).getByText("Not available on Solana")).toBeTruthy();
    expect(within(status).getByText("No verified program.")).toBeTruthy();
    const label = screen.getByText("Token or contract");
    expect(label.parentElement?.className).toContain("hidden");
  });

  it("shows the program being watched", () => {
    render1({
      nodeData: sol,
      svm: {
        supported: true,
        programIds: ["JUP1"],
        defaultConfig: { contractAddress: "JUP1" },
        source: "Jupiter docs",
      },
    });
    expect(screen.getByText("Watching program")).toBeTruthy();
    expect(screen.getByText("JUP1")).toBeTruthy();
    expect(screen.getByText("Source: Jupiter docs")).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
    expect(
      screen.getByText("Token or contract").parentElement?.className
    ).toContain("hidden");
  });

  it("warns when a protocol spans several programs", () => {
    render1({
      nodeData: sol,
      svm: {
        supported: true,
        programIds: ["P1", "P2"],
        defaultConfig: { contractAddress: "P1" },
        source: "docs",
        partial: true,
      },
    });
    expect(screen.getByText("Watching programs")).toBeTruthy();
    expect(screen.getByText(/This protocol spans 2 programs/)).toBeTruthy();
    expect(screen.getByText("P2")).toBeTruthy();
  });

  it("shows a blank program when the default config has no address", () => {
    render1({
      nodeData: sol,
      svm: {
        supported: true,
        programIds: ["P1"],
        defaultConfig: {},
        source: "docs",
      },
    });
    expect(screen.getByText("Watching program")).toBeTruthy();
  });

  it("shows nothing Solana specific when the catalog sent no verdict", () => {
    render1({ nodeData: sol });
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByText(/Watching program/)).toBeNull();
    expect(
      screen.getByText("Token or contract").parentElement?.className
    ).not.toContain("hidden");
  });

  it("ignores the verdict on another chain", () => {
    render1({
      nodeData: { chain: "base-mainnet" },
      svm: { supported: false, reason: "nope" },
    });
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("OnchainTriggerFields interface dialog", () => {
  const abi = JSON.stringify([{ type: "event", name: "Swap", inputs: [] }]);

  it("opens for the contract and saves the pasted ABI, then refreshes events", async () => {
    getContractEvents.mockResolvedValue({ events: [], source: "empty" });
    submitContractInterface.mockResolvedValue({ events: [{ name: "Swap" }] });
    const { client } = render1({
      nodeData: { ...withAddress, chain: "base-mainnet" },
    });
    const invalidate = vi.spyOn(client, "invalidateQueries");

    fireEvent.click(await screen.findByRole("button", { name: "Paste ABI" }));
    expect(await screen.findByText("Submit ABI")).toBeTruthy();
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(ADDR)).toBeTruthy();

    const save = within(dialog).getByRole("button", {
      name: "Save interface",
    }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: abi },
    });
    expect(within(dialog).getByText("1 event found")).toBeTruthy();
    expect(getContractEvents).toHaveBeenCalledTimes(1);

    fireEvent.click(save);
    await waitFor(() =>
      expect(submitContractInterface).toHaveBeenCalledWith(
        {
          chain: "base-mainnet",
          address: ADDR,
          artifact: [{ type: "event", name: "Swap", inputs: [] }],
          family: "evm",
        },
        undefined
      )
    );
    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: automationBuilderKeys.contractEventsAll(),
      })
    );
    await waitFor(() => expect(getContractEvents).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText("Submit ABI")).toBeNull());
  });

  it("is an IDL dialog on Solana, using the default chain when none is stored", async () => {
    getContractEvents.mockResolvedValue({ events: [], source: "empty" });
    render1({ nodeData: { ...withAddress, chain: "solana-mainnet" } });
    fireEvent.click(await screen.findByRole("button", { name: "Paste IDL" }));
    expect(await screen.findByText("Submit IDL")).toBeTruthy();
  });

  it("closing it without saving writes nothing", async () => {
    getContractEvents.mockResolvedValue({ events: [], source: "empty" });
    render1({ nodeData: withAddress });
    fireEvent.click(await screen.findByRole("button", { name: "Paste ABI" }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByText("Submit ABI")).toBeNull());
    expect(submitContractInterface).not.toHaveBeenCalled();
    expect(getContractEvents).toHaveBeenCalledTimes(1);
  });
});
