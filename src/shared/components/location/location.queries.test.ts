import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { locationKeys, locationQueries } from "./location.queries";

const m = vi.hoisted(() => ({
  GetCountries: vi.fn(),
  GetState: vi.fn(),
  GetCity: vi.fn(),
}));
vi.mock("react-country-state-city", () => m);

const countries = [{ id: 1, name: "Nigeria" }] as never;
const states = [{ id: 7, name: "Lagos" }] as never;
const run = <T>(opts: unknown) =>
  new QueryClient().fetchQuery(opts as never) as Promise<T>;

describe("location keys", () => {
  it("match the literals they replaced", () => {
    expect(locationKeys.countries()).toEqual(["countries"]);
    expect(locationKeys.states("Nigeria")).toEqual(["states", "Nigeria"]);
    expect(locationKeys.states(undefined)).toEqual(["states", undefined]);
    expect(locationKeys.cities("Nigeria", "Lagos")).toEqual([
      "cities",
      "Nigeria",
      "Lagos",
    ]);
  });

  it("options keys equal the factory keys", () => {
    expect(locationQueries.countries().queryKey).toEqual(
      locationKeys.countries()
    );
    expect(locationQueries.states("Nigeria", countries).queryKey).toEqual(
      locationKeys.states("Nigeria")
    );
    expect(
      locationQueries.cities("Nigeria", "Lagos", countries, states).queryKey
    ).toEqual(locationKeys.cities("Nigeria", "Lagos"));
  });
});

describe("location queryFns", () => {
  it("countries calls the library and propagates rejection", async () => {
    m.GetCountries.mockResolvedValueOnce(countries);
    await expect(run(locationQueries.countries())).resolves.toBe(countries);
    m.GetCountries.mockRejectedValueOnce(new Error("down"));
    await expect(
      run({ ...locationQueries.countries(), retry: false })
    ).rejects.toThrow("down");
  });

  it("states resolves the country id, and is empty for an unknown country", async () => {
    m.GetState.mockResolvedValueOnce(states);
    await expect(
      run(locationQueries.states("Nigeria", countries))
    ).resolves.toBe(states);
    expect(m.GetState).toHaveBeenLastCalledWith(1);
    await expect(
      run(locationQueries.states("Atlantis", countries))
    ).resolves.toEqual([]);
    await expect(
      run(locationQueries.states(undefined, countries))
    ).resolves.toEqual([]);
  });

  it("cities needs both parents and passes both ids", async () => {
    m.GetCity.mockResolvedValueOnce([{ id: 9 }]);
    await expect(
      run(locationQueries.cities("Nigeria", "Lagos", countries, states))
    ).resolves.toEqual([{ id: 9 }]);
    expect(m.GetCity).toHaveBeenLastCalledWith(1, 7);
    await expect(
      run(locationQueries.cities("Nigeria", undefined, countries, states))
    ).resolves.toEqual([]);
    await expect(
      run(locationQueries.cities("Nigeria", "Nowhere", countries, states))
    ).resolves.toEqual([]);
  });
});
