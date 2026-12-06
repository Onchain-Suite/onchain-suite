import { useQuery } from "@tanstack/react-query";

import { locationQueries } from "../location.queries";

export const useCountries = () => useQuery(locationQueries.countries());

// Custom hook for states data
export const useStates = (countryName?: string) => {
  const { data: countries = [] } = useCountries();

  return useQuery({
    ...locationQueries.states(countryName, countries),
    enabled: !!countryName && countries.length > 0,
  });
};

// Custom hook for cities data
export const useCities = (countryName?: string, stateName?: string) => {
  const { data: countries = [] } = useCountries();
  const { data: states = [] } = useStates(countryName);

  return useQuery({
    ...locationQueries.cities(countryName, stateName, countries, states),
    enabled:
      !!countryName && !!stateName && countries.length > 0 && states.length > 0,
  });
};
