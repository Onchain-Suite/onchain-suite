import {
  createParser,
  parseAsInteger,
  parseAsStringLiteral,
} from "nuqs/server";

import {
  LOOPS_FILTERS,
  LOOPS_SEARCH_MAX_LENGTH,
  type LoopsFilter,
} from "./loops-list";

/** A page is a whole number from 1; anything else falls back to the default. */
const parseAsPage = createParser<number>({
  parse: (raw) => {
    const n = parseAsInteger.parse(raw);
    return n !== null && n >= 1 ? n : null;
  },
  serialize: (n) => String(n),
});

/** Search text, cut to a length that is safe in a URL. */
const parseAsSearch = createParser<string>({
  parse: (raw) => raw.slice(0, LOOPS_SEARCH_MAX_LENGTH),
  serialize: (s) => s.slice(0, LOOPS_SEARCH_MAX_LENGTH),
});

/** The Loops list's shareable state: `?status=paused&q=welcome&page=2`. */
export const loopsParsers = {
  status: parseAsStringLiteral<LoopsFilter>(LOOPS_FILTERS).withDefault("all"),
  q: parseAsSearch.withDefault(""),
  page: parseAsPage.withDefault(1),
};
