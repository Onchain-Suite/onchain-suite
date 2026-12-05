"use client";
import {
  Globe02Icon,
  RefreshIcon,
  Tick02Icon,
  UnfoldMoreIcon,
} from "@hugeicons/core-free-icons";
import { useCallback, useId, useMemo, useState } from "react";
import type { Country } from "react-country-state-city/dist/esm/types";

import { hugeicon } from "@/components/common/hugeicon";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { cn } from "@/lib/utils";

import { useCountries } from "./hooks";
import { ErrorDisplay, LoadingSpinner } from "./shared";
import type { BaseSelectProps } from "./types";
import { createCountryMap, getCountryFlag } from "./utils";

const ArrowPathIcon = hugeicon(RefreshIcon, "ArrowPathIcon");
const CheckIcon = hugeicon(Tick02Icon, "CheckIcon");
const ChevronUpDownIcon = hugeicon(UnfoldMoreIcon, "ChevronUpDownIcon");
const GlobeAltIcon = hugeicon(Globe02Icon, "GlobeAltIcon");

export function CountrySelect({
  value,
  onValueChange,
  placeholder = "Select country...",
  disabled = false,
  className,
}: BaseSelectProps) {
  const [open, setOpen] = useState(false);
  // Ties the trigger to the list it opens (aria-controls on a combobox).
  const listboxId = useId();

  const {
    data: countries = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useCountries();

  // Memoize country map for O(1) lookups
  const countryMap = useMemo(() => createCountryMap(countries), [countries]);

  // Memoize selected country lookup
  const selectedCountry = useMemo(() => {
    return value ? countryMap.get(value) : undefined;
  }, [value, countryMap]);

  // Memoize countries with flags and search values
  const countriesWithFlags = useMemo(() => {
    return countries.map((country) => ({
      ...country,
      flag: getCountryFlag(country),
      searchValue: `${country.name} ${country.iso2}`.toLowerCase(),
    }));
  }, [countries]);

  // Memoize handlers
  const handleSelect = useCallback(
    (country: Country) => {
      onValueChange(country.name);
      setOpen(false);
    },
    [onValueChange]
  );

  const handleRetry = useCallback(() => {
    refetch();
  }, [refetch]);

  // Memoize display content
  const buttonContent = useMemo(() => {
    if (isLoading || isFetching) {
      return <LoadingSpinner text="Loading countries..." />;
    }
    if (isError) {
      return <ErrorDisplay onRetry={handleRetry} isFetching={isFetching} />;
    }
    if (selectedCountry) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-lg">{getCountryFlag(selectedCountry)}</span>
          <span className="truncate">{selectedCountry.name}</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2">
        <GlobeAltIcon className="h-4 w-4" aria-hidden="true" />
        <span>{placeholder}</span>
      </div>
    );
  }, [
    isLoading,
    isFetching,
    isError,
    selectedCountry,
    placeholder,
    handleRetry,
  ]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-controls={listboxId}
          aria-expanded={open}
          disabled={disabled || isLoading}
          className={cn(
            "w-full justify-between",
            !value && "text-muted-foreground",
            isError && "border-destructive",
            className
          )}
        >
          {buttonContent}
          <ChevronUpDownIcon
            className="ml-2 h-4 w-4 shrink-0 opacity-50"
            aria-hidden="true"
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        id={listboxId}
        className="w-full p-0"
        align="start"
        style={{ minWidth: "var(--radix-popover-trigger-width)" }}
      >
        <Command>
          <CommandInput placeholder="Search countries..." />
          <CommandList>
            {isError ? (
              <div className="p-4 text-center">
                <p className="text-muted-foreground mb-2 text-sm">
                  Failed to load countries
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  disabled={isFetching}
                >
                  {isFetching ? (
                    <>
                      <div className="mr-2 h-3 w-3 animate-spin rounded-full border border-current border-t-transparent" />
                      Retrying...
                    </>
                  ) : (
                    <>
                      <ArrowPathIcon
                        className="mr-2 h-3 w-3"
                        aria-hidden="true"
                      />
                      Retry
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <>
                <CommandEmpty>No country found.</CommandEmpty>
                <CommandGroup>
                  {countriesWithFlags.map((country) => (
                    <CommandItem
                      key={country.id}
                      value={country.searchValue}
                      onSelect={() => handleSelect(country)}
                      className="flex items-center gap-2"
                    >
                      <span className="text-lg">{country.flag}</span>
                      <span className="truncate">{country.name}</span>
                      <CheckIcon
                        className={cn(
                          "ml-auto h-4 w-4 shrink-0",
                          value === country.name ? "opacity-100" : "opacity-0"
                        )}
                        aria-hidden="true"
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
