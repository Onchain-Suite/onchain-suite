import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  AppIconCluster,
  ChainIconCluster,
  TokenIconCluster,
} from "./icon-cluster";

describe("ChainIconCluster", () => {
  it("renders the logo bundled with the app first (alt = label)", () => {
    render(<ChainIconCluster chains={["eth-mainnet"]} />);
    const img = screen.getByAltText("Ethereum");
    expect(img).toHaveAttribute("src", "/onchain/chains/ethereum.webp");
  });

  it("collapses chains that resolve to the same label", () => {
    // "eth" and "eth-mainnet" are both Ethereum - one chip, not two.
    render(<ChainIconCluster chains={["eth", "eth-mainnet"]} />);
    expect(screen.getAllByAltText("Ethereum")).toHaveLength(1);
  });

  it("still attempts a Cloudinary logo for an uncurated chain (extensible by upload)", () => {
    render(<ChainIconCluster chains={["zksync-era"]} />);
    const img = screen.getByAltText("Zksync Era");
    expect(img).toHaveAttribute(
      "src",
      expect.stringContaining("zksync-era.svg")
    );
  });

  it("cascades bundled → DefiLlama → Cloudinary → ticker chip as sources fail", () => {
    render(<ChainIconCluster chains={["eth-mainnet"]} />);
    const logo = () => screen.getByAltText("Ethereum");
    expect(logo()).toHaveAttribute("src", "/onchain/chains/ethereum.webp");
    fireEvent.error(logo());
    expect(logo()).toHaveAttribute("src", expect.stringContaining("llamao.fi"));
    fireEvent.error(logo());
    expect(logo()).toHaveAttribute(
      "src",
      expect.stringContaining("cloudinary")
    );
    fireEvent.error(logo());
    expect(screen.getByText("ETH")).toBeInTheDocument();
  });

  describe("an image that finished before React attached onError", () => {
    afterEach(() => vi.restoreAllMocks());

    const finished = (decode: () => Promise<void>) => {
      vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(
        true
      );
      Object.defineProperty(HTMLImageElement.prototype, "decode", {
        configurable: true,
        value: vi.fn(decode),
      });
    };

    it("moves on to the next source when it had failed", async () => {
      finished(() => Promise.reject(new Error("broken")));
      render(<ChainIconCluster chains={["celo-mainnet"]} />);
      // Every source fails, so the cascade runs out to the ticker.
      expect(await screen.findByText("CEL")).toBeInTheDocument();
    });

    it("keeps it when it had loaded", async () => {
      finished(() => Promise.resolve());
      render(<ChainIconCluster chains={["eth-mainnet"]} />);
      await Promise.resolve();
      expect(screen.getByAltText("Ethereum")).toHaveAttribute(
        "src",
        "/onchain/chains/ethereum.webp"
      );
    });
  });

  it("shows a +N overflow chip past the max", () => {
    render(
      <ChainIconCluster
        max={2}
        chains={["eth", "base", "arbitrum", "optimism"]}
      />
    );
    expect(screen.getByText("+2")).toBeInTheDocument();
  });

  it("renders a dash when the wallet has no on-chain activity", () => {
    render(<ChainIconCluster chains={[]} />);
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("labels the cluster for screen readers", () => {
    render(<ChainIconCluster chains={["eth-mainnet", "solana-mainnet"]} />);
    expect(
      screen.getByLabelText("Active on Ethereum, Solana")
    ).toBeInTheDocument();
  });
});

describe("AppIconCluster", () => {
  it("renders a real logo per curated protocol (alt = label)", () => {
    render(<AppIconCluster protocols={["aave_v3", "uniswap_v3"]} />);
    expect(screen.getByAltText("Aave")).toBeInTheDocument();
    expect(screen.getByAltText("Uniswap")).toBeInTheDocument();
  });

  it("collapses a protocol's markets to one chip (aave_v2 + aave_v3)", () => {
    render(<AppIconCluster protocols={["aave_v2", "aave_v3"]} />);
    expect(screen.getAllByAltText("Aave")).toHaveLength(1);
  });

  it("labels the cluster with the Uses verb", () => {
    render(<AppIconCluster protocols={["aave_v3", "uniswap_v3"]} />);
    expect(screen.getByLabelText("Uses Aave, Uniswap")).toBeInTheDocument();
  });

  it("renders a dash when the wallet uses no protocols", () => {
    render(<AppIconCluster protocols={[]} />);
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("prefers catalogue chips - name as label, Cloudinary logo first", () => {
    render(
      <AppIconCluster
        protocols={["some_dex_v2"]}
        chips={[
          {
            slug: "some_dex_v2",
            name: "SomeDEX",
            logoUrls: [
              "https://res.cloudinary.com/dwnkqkx8q/image/fetch/f_auto,q_auto/https://icons.llamao.fi/icons/protocols/some-dex",
              "https://icons.llamao.fi/icons/protocols/some-dex",
            ],
          },
        ]}
      />
    );
    const img = screen.getByAltText("SomeDEX");
    expect(img).toHaveAttribute("src", expect.stringContaining("cloudinary"));
  });

  it("falls back to protocolVisual for a chip the catalogue didn't resolve", () => {
    render(
      <AppIconCluster
        protocols={["aave_v3"]}
        chips={[{ slug: "aave_v3", name: null, logoUrls: [] }]}
      />
    );
    // No catalogue name/logo → resolved locally as Aave.
    expect(screen.getByAltText("Aave")).toBeInTheDocument();
  });
});

describe("TokenIconCluster", () => {
  it("shows a token logo image when present, with the symbol as alt", () => {
    render(
      <TokenIconCluster
        tokens={[
          {
            symbol: "USDC",
            name: "USD Coin",
            logoUrl: "https://l/usdc.png",
            chain: "eth-mainnet",
          },
        ]}
      />
    );
    const img = screen.getByAltText("USDC");
    expect(img).toHaveAttribute("src", "https://l/usdc.png");
  });

  it("falls a logo-less token back to its chain icon (WETH → Ethereum)", () => {
    render(
      <TokenIconCluster
        tokens={[
          {
            symbol: "WETH",
            name: "Wrapped Ether",
            logoUrl: null,
            chain: "eth-mainnet",
          },
        ]}
      />
    );
    // No token logo, so the first source is its chain's bundled icon.
    const img = screen.getByAltText("WETH");
    expect(img).toHaveAttribute("src", "/onchain/chains/ethereum.webp");
  });

  it("falls back to the ticker chip only when there's no logo and no chain", () => {
    render(
      <TokenIconCluster
        tokens={[{ symbol: "FOO", name: "Foo", logoUrl: null, chain: null }]}
      />
    );
    expect(screen.getByText("FOO")).toBeInTheDocument();
  });

  it("labels the cluster with the Holds verb, preferring symbol then name", () => {
    render(
      <TokenIconCluster
        tokens={[
          { symbol: "ETH", name: null, logoUrl: null },
          { symbol: null, name: "Dai Stablecoin", logoUrl: null },
        ]}
      />
    );
    expect(
      screen.getByLabelText("Holds ETH, Dai Stablecoin")
    ).toBeInTheDocument();
  });

  it("renders a dash when the wallet holds no tokens", () => {
    render(<TokenIconCluster tokens={[]} />);
    expect(screen.getByText("-")).toBeInTheDocument();
  });
});
