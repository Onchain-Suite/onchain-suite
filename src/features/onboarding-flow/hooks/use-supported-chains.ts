"use client";

import { useQuery } from "@tanstack/react-query";

import { SUPPORTED_CHAINS, type SupportedChain } from "../data/chains";
import { onboardingFlowQueries } from "../onboarding-flow.queries";

/** Returns the supported chains, defaulting to the static list on first render / on error. */
export function useSupportedChains(): SupportedChain[] {
  const { data } = useQuery(onboardingFlowQueries.supportedChains());
  return data ?? SUPPORTED_CHAINS;
}
