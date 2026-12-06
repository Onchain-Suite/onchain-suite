import { apiClient } from "@/lib/api-client";

import type { SupportedChain } from "./data/chains";
import { toSupportedChains } from "./utils/supported-chains";

export const chainsService = {
  /** `GET /chains`, silent: a failure falls back to the static list. */
  async listSupported(): Promise<SupportedChain[]> {
    const res = await apiClient.get("/chains", {
      headers: { "x-onchain-silent-error": "1" },
    });
    return toSupportedChains(res.data as unknown);
  },
};
