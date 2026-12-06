import { queryOptions } from "@tanstack/react-query";
import { GetCity, GetCountries, GetState } from "react-country-state-city";
import type {
  City,
  Country,
  State,
} from "react-country-state-city/dist/esm/types";

export const locationKeys = {
  countries: () => ["countries"] as const,
  states: (countryName: string | undefined) => ["states", countryName] as const,
  cities: (countryName: string | undefined, stateName: string | undefined) =>
    ["cities", countryName, stateName] as const,
};

/**
 * Static reference data from `react-country-state-city`. States and cities are
 * resolved through the already-loaded parent lists, so `enabled` (parents
 * loaded) stays at the call site.
 */
export const locationQueries = {
  countries: () =>
    queryOptions<Country[]>({
      queryKey: locationKeys.countries(),
      queryFn: () => GetCountries(),
      staleTime: Infinity,
      gcTime: 1000 * 60 * 60 * 24 * 7, // 7 days cache time
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      refetchOnWindowFocus: false,
      refetchOnMount: false,
    }),

  states: (countryName: string | undefined, countries: readonly Country[]) =>
    queryOptions<State[]>({
      queryKey: locationKeys.states(countryName),
      queryFn: async () => {
        if (!countryName) return [];
        const country = countries.find((c) => c.name === countryName);
        if (!country) return [];
        return GetState(country.id);
      },
      staleTime: 1000 * 60 * 60, // 1 hour
      gcTime: 1000 * 60 * 60 * 24, // 24 hours
      retry: 2,
    }),

  cities: (
    countryName: string | undefined,
    stateName: string | undefined,
    countries: readonly Country[],
    states: readonly State[]
  ) =>
    queryOptions<City[]>({
      queryKey: locationKeys.cities(countryName, stateName),
      queryFn: async () => {
        if (!countryName || !stateName) return [];
        const country = countries.find((c) => c.name === countryName);
        const state = states.find((s) => s.name === stateName);
        if (!country || !state) return [];
        return GetCity(country.id, state.id);
      },
      staleTime: 1000 * 60 * 30, // 30 minutes
      gcTime: 1000 * 60 * 60 * 12, // 12 hours
      retry: 2,
    }),
};
