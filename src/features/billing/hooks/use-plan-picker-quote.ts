"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { billingService } from "../billing.service";
import type { LineQuote } from "../contracts";
import type { PlanSelection } from "../types/plan-picker";

const QUOTE_DEBOUNCE_MS = 250;

function useDebouncedValue<T>(value: T): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const h = window.setTimeout(() => setDebounced(value), QUOTE_DEBOUNCE_MS);
    return () => window.clearTimeout(h);
  }, [value]);
  return debounced;
}

/**
 * The backend quote for the picked line, size and seats (debounced). Seats are
 * re-quoted too so the headline total is the backend's own plan+seats figure
 * (never a client sum): shown == charged. Pay-as-you-go has no quote.
 */
export interface PlanPickerQuote {
  quote: LineQuote | undefined;
  /** The quote request failed or had no usable price: show the price as unknown. */
  unavailable: boolean;
}

export function usePlanPickerQuote(
  selection: PlanSelection,
  units: number,
  extraSeats: number
): PlanPickerQuote {
  const debouncedUnits = useDebouncedValue(units);
  const debouncedSeats = useDebouncedValue(extraSeats);

  const quoteQuery = useQuery({
    queryKey: [
      "billing",
      "line-quote",
      selection,
      debouncedUnits,
      debouncedSeats,
    ],
    queryFn: () =>
      billingService.getLineQuote(
        selection === "send" ? "send" : "suite",
        debouncedUnits,
        { extraSeats: debouncedSeats }
      ),
    enabled: selection !== "payg",
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
  const unavailable = quoteQuery.isError;
  return { quote: unavailable ? undefined : quoteQuery.data, unavailable };
}
