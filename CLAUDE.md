# CLAUDE.md - Frontend rendering & engineering guide

This file guides anyone (humans or AI agents) editing the OnchainSuite frontend.
Its job is to push the codebase toward **world-class production rendering
performance** and **maintainable frontend engineering**.

Scope right now: **rendering speed + frontend architecture only**. Do NOT make
design/visual decisions - the team hasn't finalized design. Keep existing
visuals; change *how* things render, not *how they look*. When a change forces a
visual choice, keep it minimal and theme-token based, and call it out.

Stack: Next.js 16 (App Router) · React 19 · TypeScript · React Query v5 ·
zustand · nuqs ·
Tailwind v4 · shadcn/ui · Hugeicons · motion (`motion/react`) · Recharts · ReactFlow ·
axios · react-hook-form + zod.

---

## 0. Standing directives

1. Implement the latest API endpoints from the backend's OpenAPI contract,
   `openapi/swagger.json` (generated types: `src/lib/api-types.ts`, via
   `bun run api:types`; CI fails if they drift). There is no `docs/backend.md`;
   where the spec is thin, read the backend source. Model typed
   request/response contracts, never `any`.
2. Reduce frontend render time as much as possible - this whole document is how.
3. Model the domain **wallet-first** (Section 0.5). It's the product standard,
   shared with the backend; UI/data contracts must conform.
4. **Keep the tree tidy (Section 15).** Feature-first folders, backend
   contracts in `<feature>/contracts/`, tests colocated, and no file over
   250 lines (200 preferred). Structure is the thing that decays silently.
5. **No em-dashes.** Never use the em-dash character (Unicode `U+2014`) anywhere
   in the frontend: not in UI copy, string literals, JSX text, or comments. Use
   a hyphen (`-`), a comma, a colon, or restructure the sentence. This keeps
   copy consistent and on-brand. (Ellipsis `…` and arrows `→` are fine.)
6. **Data integrity first: we are an AI and data company.** Every number on
   screen must be true and audited. Read figures from the API contract exactly
   as defined; a field read under the wrong name gives a silent 0, which is a
   bug. Missing or unknown data renders as unknown (`-`, with "No data" for
   screen readers), never as `0` or `$0`. Format through the shared formatter
   (`src/shared/utils/number-format.ts`); never scale token amounts in the UI by
   a guessed 18 decimals. Prefer long-lasting fixes at the source (backend
   contract, canonical model) over patching one screen. See the backend
   CLAUDE.md, "What we are", for the full rule.
7. **Design tokens only, no hardcoded colors.** Every color comes from the
   design system in `src/styles/globals.css`: Tailwind semantic utilities
   (`bg-primary`, `text-foreground`, `bg-card`, `border-border`,
   `text-muted-foreground`, `text-link`, `bg-success-bg`/`text-success`,
   `text-error`, ...) in components, and `var(--token)` in CSS. Never write a
   hex/`rgb()`/`oklab()` value, an arbitrary `bg-[#…]`, or a raw palette class
   (`text-blue-600`, `bg-red-50`, `text-white`) in a component. Semantic
   tokens already flip under `.dark`, so a tokenized component needs no
   `dark:` variants; if you are writing `dark:` to fix a color, use a token
   instead. When no token fits, **add one** (define it in `:root` and `.dark`,
   map it in `@theme` as `--color-<name>`), don't inline the value. For an
   alpha tint use `color-mix(in srgb, var(--token) N%, transparent)` or the
   utility's `/N` modifier. Text must pass WCAG AA contrast (4.5:1 body,
   3:1 large) in **both** themes. Lint enforces the color rules
   (`onchain/no-raw-colors`, `tools/oxlint-plugin-onchain/`; its allowlist is
   in `.oxlintrc.json`).
8. **Every interactive element shows a pointer cursor.** Buttons, links,
   dropdown and menu items, tabs, options, toggles, chips and clickable
   cards/rows. `globals.css` handles semantic elements and ARIA roles
   (`button`, `a[href]`, `[role=menuitem|option|tab|switch|...]`), and
   disabled controls get `not-allowed`. If you put `onClick` on a `div`,
   `span` or `tr`, prefer a `<button>` or a role; otherwise add
   `cursor-pointer` yourself. Never write `cursor-default` on something
   clickable.

---

## 0.5 Product data contracts (wallet-first - shared standard)

Mirrors the backend `CLAUDE.md` Section 2.5. These are product invariants; the
frontend consumes and must not contradict them.

1. **Wallet is the identity.** Type a contact around `walletAddress` as the primary
   key; `email`, `farcaster`/FID, `x`, `ens`, `telegram`, `discord` are optional
   **channel handles** (`{ value, source, verifiedAt, optInAt }`). A wallet with
   zero channels is valid - never gate UI (forms, tables, selection) on an email
   existing, and never send an empty email as required.
2. **Channel-aware reachability.** "reachable on in-app push" ≠ "has email". Model
   reachability per channel in audience/segment builders; don't assume email.
3. **Never render PII from plaintext assumptions.** Email/FID/X/Discord are PII and
   are blind-indexed/encrypted server-side. Display only what the API returns
   (decrypted at the boundary); don't build client-side joins/dedup on raw email -
   use the server's contact id / wallet.
4. **Multi-channel, one trigger.** The automation builder's send nodes are siblings
   - `{ Send Email, Send In-App Push, Post to Discord, Post to Telegram, Post to
   Farcaster }` - over a shared trigger/segment contract. Per-channel analytics
   differ (email: Sent/Delivered/Opened/Clicked; in-app: Delivered/Viewed/
   Dismissed/Clicked; posts: Posted/Reactions/Replies) - type them separately.
5. **Protocol Plays** are versioned specs the user forks into an editable
   automation; render the gallery by tier (Starter first) with "Ready to fork" vs
   "Needs setup" from the Play's tier/gate. First-mile shows an auto-generated
   cohort insight with a no-email CTA ("reach these wallets with an in-app push").

---

## 0.6 Deploy & infrastructure

Where things run (so links, env and DNS land in the right place):

- **Frontend: Vercel.** Builds the `main` branch only (dev branches and PRs do
  not deploy). Config in `vercel.json` (bun). Env vars (incl. any
  `NEXT_PUBLIC_*`) are set in the Vercel project, not in a committed `.env`.
  The backend API key is `BACKEND_API_KEY` (server-only, set in Vercel), read
  through `getBackendApiKey` / `setServerApiKey` in `src/lib/backend.ts`.
  Never add a `NEXT_PUBLIC_*` key fallback: it ships to the browser.
- **Env guard.** `src/lib/env/server.ts` (t3-env, imported by
  `next.config.ts`) fails a production build that is missing a required var:
  `BACKEND_API_KEY`, `PAYLOAD_SECRET`, `DATABASE_URI`. Only when
  `VERCEL_ENV=production`; CI and local builds run without secrets, but a set
  URL var must still be a valid URL. A new var the app cannot run without is
  added there in the same PR that reads it.
- **Backend: a DigitalOcean droplet** (not Render). `api.onchainsuite.com`
  serves the API from the `ocs-server` process (there is also `ocs-worker`).
  Deploy is **automatic**: the droplet redeploys itself after a merge, so no
  manual restart is needed.
- **DNS / domain: GoDaddy** manages `onchainsuite.com`. DNS changes (e.g. the
  wildcard `*.onchainsuite.com` for per-org published subdomains) are made in
  GoDaddy; `api` stays an A record to the droplet IP. Note: a Vercel **wildcard**
  domain needs Vercel to manage DNS (nameservers), so enabling per-org
  subdomains means delegating DNS to Vercel - recreate the `api` + email records
  in Vercel DNS first.

---

## 1. Golden rules (read first)

1. **Server Components by default.** Add `"use client"` only when a file needs
   state, effects, refs, browser APIs, or event handlers. Push client boundaries
   as far down the tree as possible (leaf, not page).
2. **Render only what's visible.** Paginate or virtualize anything that can grow
   past ~100 rows/items. Never map thousands of nodes into the DOM.
3. **Fetch once, cache, don't re-fetch on focus/reconnect.** The shared
   `QueryClient` defaults already enforce this - keep it that way.
4. **Every async op is bounded.** Long/agentic calls (MCP, enrichment, streams)
   must have a timeout and an abort path. No request may hang forever.
5. **Stable references.** Memoize derived data and callbacks that feed memoized
   children, effect deps, or query keys. Don't allocate new objects/arrays in
   render that become dependencies.
6. **Measure before and after.** Use the React Profiler / Web Vitals; don't
   guess. A change "for perf" without a number is a maybe.
7. **Type the boundary.** One typed service per API family; unwrap the
   `{ success, data }` envelope once, in the service - components consume typed
   data.

---

## 2. Rendering model (RSC, client boundaries, streaming)

- **Default to Server Components** for pages, layouts, and static/presentational
  subtrees. They ship zero JS and render data on the server.
- **`"use client"` is a cost.** Everything it imports ships to the browser. A
  client page that renders 20 static sections is 20 sections of needless JS.
  Extract the interactive bit into a small client component and keep the rest
  server-rendered.
- **Co-locate the boundary.** Prefer `Parent(server) → InteractiveChild(client)`
  over making the whole page client just for one button.
- **Stream with Suspense.** Wrap slow data regions in `<Suspense>` with a
  skeleton so the shell paints immediately. Don't block the whole route on the
  slowest query.
- **`loading.tsx` / `error.tsx`** per route segment for instant feedback and
  resilient failures.
- **Never import server-only code into client files** (and vice versa). Keep
  service modules isomorphic or clearly split.

## 3. Data fetching & caching

- **React Query is the only server-state library.** SWR was removed on
  2026-12-05; don't add it or another fetching cache back. Conventions:
  - **One client, set up per the TanStack Next.js App Router guide**:
    `getQueryClient()` in `src/lib/query/get-query-client.ts` (a new client
    per server request, one singleton in the browser, never `useState`). It
    owns the global defaults (`refetchOnWindowFocus: false`,
    `refetchOnReconnect: false`, `staleTime` 5 min, `retry: 1`, pending
    queries dehydrated for streaming). Inherit them; override per-query only
    with a reason. Devtools are mounted in dev builds.
  - **Define queries with `queryOptions`, next to the service**: each service
    exports a `<family>Keys` factory (hierarchical, every input included:
    `["intelligence","query", queryId, "results", { page, limit }]`) and a
    `<family>Queries` object of `queryOptions(...)`. Components call
    `useQuery({ ...familyQueries.thing(id), enabled })`; cache writes use
    `familyQueries.thing(id).queryKey`, which types `setQueryData` from the
    `queryFn`. No inline `queryKey: [...]` literals outside `*.queries.ts` /
    `*.service.ts` (all migrated on 2026-12-06; keep it at zero). Cache calls
    (`invalidateQueries`, `setQueryData`, ...) use the factory keys too. Reference:
    `src/shared/services/organization.service.ts`.
  - **Prefetch on the server for new routes**: in a Server Component,
    `getQueryClient().prefetchQuery(familyQueries.thing(id))`, then wrap the
    client subtree in `<HydrationBoundary state={dehydrate(queryClient)}>`, so
    data starts loading with the HTML instead of after hydration.
  - `enabled` to gate dependent queries; never fire with missing inputs.
  - Mutations: `onSuccess` invalidates the minimal set of keys. Use optimistic
    updates for snappy UX, with rollback in `onError`.
- **One endpoint = one `queryOptions` = one key.** Each service exports a key
  factory (`xKeys`, `as const` tuples) and `xQueries` (`queryOptions`) next to
  it; every reader uses `useQuery({ ...xQueries.detail(orgId), enabled })`, and
  `setQueryData` / `invalidateQueries` use `xQueries.detail(orgId).queryKey`.
  A derived view (a boolean, a count) uses `select`, never a different key:
  a second key for the same endpoint is a second request. Include the org id the
  request is made for. Reference: `project-settings.service.ts`,
  `audience.service.ts` (`audienceQueries.overview`).
- **Keys are typed globally.** `src/lib/query/query-keys.ts` registers
  `queryKey`/`mutationKey` as `[QueryDomain, ...unknown[]]` through TanStack's
  `Register`, so a key whose first segment is not a listed domain fails `tsc`
  (and `data` loses its type when a key is a plain `string[]`). Adding a domain
  is an explicit edit to `QUERY_DOMAINS` there. Build keys with `as const`.
- **One service layer per domain** (`*.service.ts`). It owns URLs, headers
  (`x-org-id`), envelope unwrapping, and typed responses. Example pattern:
  `features/intelligence/intelligence.service.ts`. Components never call axios
  directly.
- **Parallelize, don't waterfall.** Independent requests run with
  `Promise.all` / parallel queries - not awaited one after another.
- **Debounce user-driven fetches** (search, audience estimate) ~300–400ms; see
  `features/campaigns/.../audience-step.tsx`.
- **Bound long calls.** Pass `signal` (AbortController) and a `timeout` to
  agentic/streaming requests; expose a Stop control. The MCP query in
  `intelligence.service.ts` / `query/index.tsx` is the reference.
- **Don't store server data in component state** when a query can own it (avoids
  duplicate sources of truth and extra renders).

## 4. Rendering data fast (lists, tables, grids)

- **Paginate at the source.** Request `page`/`limit`; render a page, not a
  dataset. Backends cap rows (e.g. SQL results cap at 500) - respect it.
- **Virtualize large/variable lists.** Add **`@tanstack/react-virtual`** (not
  currently installed) for any list/table that can exceed a screen - render only
  rows in view. Mandatory for results grids, audience tables, long histories.
- **Derive with `useMemo`.** Compute columns, filtered/sorted rows, totals once
  per input change - not every render. Heavy transforms belong in memos or the
  service, not inline JSX.
- **Stable, meaningful `key`s** (entity id), never array index for dynamic
  lists - index keys cause remount churn and state bugs.
- **Avoid inline allocation in hot render paths.** No `style={{...}}`,
  `onClick={() => ...}` recreated per row for thousands of rows when it can be
  hoisted or memoized.
- **Format on demand.** `toLocaleString`/date formatting is not free at scale -
  memoize formatters; format only visible rows.
- **Cap visible columns/data** like the SQL table does (`columns.slice(0, 8)`),
  with "show more" affordances rather than dumping everything.
- **Empty/loading/error states** are first-class - render skeletons, not blank
  layout shifts.

## 5. Icons (fast, no bloat)

- **Hugeicons is the icon set** (since 2026-11-10): `@hugeicons/core-free-icons`
  for the glyphs, `@hugeicons/react` to render them. Heroicons, Phosphor and
  lucide were removed on 2026-12-05 and their imports are a lint error
  (`no-restricted-imports` in `.oxlintrc.json`). Files migrated then define module-level
  `const XIcon = hugeicon(...)` aliases under the old names; new code renders
  `<Icon icon={...} />` directly.
- **Per-icon named imports only**, rendered through the shared wrapper:
  `import { Search01Icon } from "@hugeicons/core-free-icons"` +
  `<Icon icon={Search01Icon} className="size-4" />` from
  `@/components/common`. Where a component is needed (sidebar
  rows, menus), use `hugeicon(Search01Icon, "SearchGlyph")` at module level.
  The barrel is listed in `experimental.optimizePackageImports`, so named
  imports stay tree-shaken.
- **Never build a dynamic "all icons" map/registry** or `import * as Icons` - it
  defeats tree-shaking and ships the whole set. Map your own string→icon
  lookups explicitly with only the icons you use.
- **`currentColor` + Tailwind text color** for theming; don't hardcode icon
  fills. Set explicit `size-*` so icons never cause layout shift (CLS).
- **Decorative by default**: the wrapper sets `aria-hidden`; label the
  interactive element, not the glyph.
- For **very large icon counts** in one view (e.g. a chain/token picker),
  prefer a single SVG **sprite** (`<use href="#id">`) or lazy-load the icon
  module, instead of dozens of React icon components mounting at once.
- Don't wrap every icon in `motion.*`; animate the container, not each SVG.

## 6. Re-render hygiene

- **Split components** so state changes re-render the smallest subtree. A giant
  component (e.g. a 3000-line query view) re-renders everything on every
  keystroke - extract the input, the results table, the chat thread, etc.
- **`React.memo`** leaf/presentational components that receive stable props.
  Pair with `useCallback`/`useMemo` for the props you pass them.
- **Colocate state** with where it's used; lift only when shared. Avoid putting
  fast-changing state (input text, scroll) high in the tree.
- **Context**: a context value that changes often re-renders all consumers.
  Split contexts by update frequency, or pass setters (stable) separately from
  values.
- **Don't pass new object/array literals** as props/deps unless memoized.
- Prefer **uncontrolled inputs** (or local state + debounce) for text fields in
  large forms; controlled + global state on every keystroke is a re-render tax.

## 7. Code-splitting & bundle size

- **`next/dynamic`** (with `ssr: false` when client-only) for heavy, below-the-
  fold, or rarely-used modules: **ReactFlow** (automation builder),
  **Recharts** (report charts), rich editors, anything pulling large deps.
- **motion** (`motion/react`; the renamed framer-motion, which is not installed) is heavy - load it only where used; prefer CSS transitions
  for simple hovers/reveals (see the landing's CSS-driven reveals). Don't import
  `motion` into otherwise-static components.
- **Avoid barrel files that re-export everything** (`index.ts` exporting a whole
  feature, or any `export *`) on hot paths - they can pull unrelated code into a
  chunk. Import from the specific module. The exception is a feature's public
  entry `src/features/<f>/index.ts` (Section 15.9): named re-exports of only
  what other features use, so a cross-feature import stays small.
- **Watch import cost.** Before adding a dependency, check its size and whether a
  platform primitive (Intl, URL, fetch, CSS) already does the job.
- Run the **bundle analyzer** when adding/upgrading deps; keep route JS lean.

## 8. Images, fonts, media

- **`next/image`** for all raster images - automatic sizing, lazy-load,
  responsive `srcset`. Always set `width`/`height` (or `fill` + sized parent) to
  avoid CLS. Add remote hosts to `next.config.ts`.
- **`next/font`** (already used in `app/layout.tsx`) for self-hosted, swap-free
  fonts. Don't add `<link>` Google Fonts.
- **Canvas/animation backdrops** must cap DPR, scale work to viewport, and pause
  when offscreen/hidden or under `prefers-reduced-motion` (see the landing hero
  canvas as the reference implementation).

## 9. Forms, inputs, interactions

- **react-hook-form + zod** for forms - uncontrolled by default, minimal
  re-renders, schema validation. Use `useWatch` for targeted subscriptions
  instead of `watch()` re-rendering the whole form.
- **Debounce/throttle** expensive change handlers (search, live estimates,
  autosave). Cancel in-flight requests when inputs change (sequence ref or
  abort).
- Keep keypress handlers cheap; defer heavy work to `requestIdleCallback` or a
  memoized effect.

## 10. Perceived performance

- **Skeletons over spinners** for content regions; reserve layout to avoid CLS.
- **Optimistic UI** for mutations that usually succeed (status toggles,
  deletes), with rollback.
- **Stream/Suspense** so the shell is interactive before data lands.
- Show progress for long ops (enrichment status polling, MCP stream activity);
  always offer a Stop/cancel.

## 11. Pitfalls we've already hit (don't regress)

- **Refetch storms:** focus/reconnect refetch was hammering the API (429s). It's
  off globally - don't re-enable per-query without cause.
- **Unbounded agent calls:** MCP "ran forever" with no timeout. All
  long/streaming calls need timeout + abort + a Stop button.
- **Envelope shape:** responses are `{ success, data }`; unwrap once in the
  service. Map backend field names exactly (e.g. SQL columns are
  `{ key, label }`, not `name`).
- **Hardcoded theme colors:** don't bake `bg-[#…]` / `rgba(...)` darks into
  components - use Tailwind **semantic tokens** (`bg-card`, `bg-muted`,
  `border-border`, `text-foreground`) so light/dark both work.
- **Giant client components** re-rendering on every keystroke - split them.

## 12. Quality gates & tooling

- **TypeScript is the contract.** Type errors fail the build
  (`typescript.ignoreBuildErrors` is `false` in `next.config.ts`); keep
  `npx tsc --noEmit` green.
- **Where the gates run.** Husky runs lint-staged before each commit
  (`pre-commit`: prettier and `oxlint --fix` on staged files only,
  `.lintstagedrc.json`), commitlint on every commit message (`commit-msg`,
  conventional commits, `.commitlintrc.json`) and only the fast
  checks before a push (`bun run lint && bun run type-check`). CI
  (`.github/workflows/ci.yml`) runs lint, the knip dead-code check
  (`bun run knip`: unused files, unused or unlisted dependencies; config
  `knip.json`), the API-types drift check, type checking, the full test suite and
  `next build` on every PR and push to `dev`, `staging` and `main`. Run
  `bun run test:run` and `bun run build` yourself before opening a PR.
- **Lint** clean - unused imports/vars inflate bundles and signal dead code.
  `bun run lint` = `oxlint` (config: `.oxlintrc.json`, ~5s including type-aware
  rules) then `prettier --check` (`lint:format`); it fails on any error. There is
  no ESLint. oxlint runs the native react, react-hooks, jsx-a11y, nextjs,
  typescript (incl. type-aware via `oxlint-tsgolint`), import and
  `no-restricted-imports` rules, plus `simple-import-sort`, `check-file` and
  `unused-imports` as JS plugins. Our own rules are a local JS plugin,
  `tools/oxlint-plugin-onchain/` (one rule per file, unit-tested with vitest):
  `onchain/no-raw-colors` (color guard; its file allowlist is an override in
  `.oxlintrc.json`), `onchain/feature-boundaries` (Section 15.9),
  `onchain/no-extraneous-dependencies` and `onchain/no-relative-packages`. To
  change a rule, edit `.oxlintrc.json`. Run `bun run lint:ox` (oxlint only),
  `bun run lint:format` (prettier check) or `bun run lint:fix`. `eslint-disable`
  comments are still honoured by oxlint. Per-file exceptions to a rule are
  `overrides` entries at the end of `.oxlintrc.json`, each commented.
- **Measure:** React DevTools Profiler for re-renders; Lighthouse / Web Vitals
  (LCP, INP, CLS) for the route; `@next/bundle-analyzer` for chunk size.
- **Targets:** LCP < 2.5s, INP < 200ms, CLS < 0.1 on key dashboard routes.

## 13. PR / change checklist

- [ ] Is this component a Server Component? If `"use client"`, is the boundary as
      small as possible?
- [ ] Any list/table that can grow - is it paginated or virtualized?
- [ ] New data fetch - typed service method, correct query key, inherits caching
      defaults, parallel (not waterfall)?
- [ ] Long/async op - timeout + abort + cancel UI?
- [ ] Derived data memoized; callbacks stable; keys are entity ids?
- [ ] Icons: Hugeicons per-import via the `Icon` wrapper, `currentColor`, fixed size, no dynamic icon registry?
- [ ] Heavy dep (chart/flow/editor/motion) dynamically imported?
- [ ] Colors use semantic tokens only - no hex, `rgb()`, `bg-[#…]` or raw
      palette classes (Section 0, directive 7); light + dark both pass AA contrast?
- [ ] Every clickable element shows a pointer cursor (Section 0, directive 8)?
- [ ] Every new file in the right folder (Section 15) - no loose files at a
      feature root?
- [ ] New/changed backend types in `<feature>/contracts/`, not inline in the
      service?
- [ ] Test colocated with the file it covers; logic pure enough to test without
      rendering?
- [ ] Every file you touched at or under 250 lines (200 preferred); none left
      larger than you found it?
- [ ] At most one `useState` per component, and no data, state or callbacks
      forwarded through a component that doesn't use them (presentation
      settings like `size`/`variant` are fine; Section 16.4)?
- [ ] Component is presentation only: logic in a hook/util, constants in
      `constants/`, props typed by a named interface (Section 16)?
- [ ] No `useEffect` that could be derived state, an event handler, a query or
      a `key` reset? Shareable view state (filters, tabs, page) in the URL?
- [ ] No duplicated logic or component; anything copied twice extracted?
- [ ] `tsc --noEmit` clean; lint clean; profiled if perf-sensitive?

## 14. Git & PR conventions

- **Do not** append the `🤖 Generated with Claude Code` trailer (or any
  tool-attribution footer) to PR descriptions or commit messages. Keep PR bodies
  and commits clean and descriptive.

## 15. File & folder layout (where things go)

The repo is **feature-first**: everything a feature owns lives under
`src/features/<feature>/`, and something moves to `src/shared` or `src/lib`
only once a **second** feature needs it. A file dropped at a feature root
"just for now" is how a 5,000-line component happens, so every file lands in a
folder with one purpose.

### 15.1 Canonical feature shape

```
src/features/<feature>/
  <family>.service.ts        # HTTP boundary: URLs, headers, envelope unwrap
  <family>.service.test.ts   # colocated, same name + .test
  contracts/                 # BACKEND CONTRACTS - types only, no runtime code
    <family>.ts              #   one file per API family in the OpenAPI spec
  components/                # one component per file
    <area>/                  #   folder per area once an area has 2+ files
  hooks/                     # use-*.ts, React only: the component's logic
  stores/                    # zustand stores for complex shared client state
  utils/                     # pure functions, no React, no network
  constants/                 # static values, option lists, limits, labels
  pages/                     # the feature's route-level compositions
  data/                      # static catalogs, fixtures, seed content
  types/                     # UI/domain types that are NOT wire contracts
```

Not every feature needs every folder - create one when it has a second file,
not before.

### 15.2 Backend contracts live in `contracts/`

Every request/response type that mirrors the backend contract belongs in
`<feature>/contracts/<family>.ts`, **not** inline in the service.

- **One file per API family**, named after the doc section it mirrors
  (`builder.ts`, `watches.ts`, `imports.ts`), so a reviewer can diff a contract
  against the docs without reading transport code. Services today carry 18-60
  exported types each, which is why nobody notices when one drifts.
- **Types only.** No axios, no functions, no constants that run. A contract file
  should be safe to import from anywhere, client or server.
- **Comment the field, not the type.** Note what the backend actually does
  (`"unavailable" means the READ failed, not that nothing is subscribed`), and
  cite the doc date when the contract changed.
- **`contracts/index.ts` is a types-only barrel**: one named
  `export type { ... } from "./<family>"` per file (never `export *`). Import
  contracts as `@/<f>/contracts` (or `./contracts` / `../contracts` inside
  the feature), never `@/<f>/contracts/<family>`; add a new file's types to
  the barrel when you add the file. Being types only, it costs no bundle.
- The service **imports and may re-export** them
  (`export type { BuilderGraph } from "./contracts"`) so moving types
  never churns call sites.
- **Never `any` at the boundary**, and unwrap the `{ success, data }` envelope
  once, in the service (Section 1).

### 15.3 `utils/` inside a feature, `src/lib/` for the app

- `<feature>/utils/` - pure, testable helpers for that feature. **Do not add
  another `lib/` folder inside a feature** (`campaigns/lib` was folded into
  `utils/` on 2026-12-05). A helper that calls a service is not pure: it is a
  `<family>.service.ts` (e.g. `campaigns/audience-sync.service.ts`).
- `src/lib/` - app-wide infrastructure only (api client, auth, dates, env).
  Feature logic never goes here.
- `src/shared/` - components, hooks, providers and types used by 2+ features.

### 15.4 Tests

- **Colocate**: `foo.ts` → `foo.test.ts`, right next to it. This is already the
  convention in ~40 files; keep it.
- `src/test/` is only for **setup, mocks, e2e and cross-feature smoke tests**.
  A unit test for one feature never lives there.
- **Extract logic so it can be tested without rendering.** Parsing, mapping,
  validation and formatting belong in `utils/` with a unit test; a test that has
  to mount a 3,000-line component to check a mapping is a design smell, not a
  testing problem. `automation/utils/builder-issues.ts` and
  `automation/utils/builder-graph.ts` are the reference: pure module, exhaustive
  unit test, component just renders the result.
- A bug fix lands **with the test that would have caught it**.

### 15.5 File size budget

- **200 lines preferred, 250 hard, for every file** (components, hooks,
  utils, services, contracts, queries). Past that, split by responsibility: a
  config panel, a results table and a canvas are three files. Exempt: static
  catalogs under `<feature>/data/`, generated files (`api-types.ts`,
  `payload-types.ts`, `*.generated.ts`), tests, and vendored `ui/` / `reui/`.
- **Lint warns past 250** (`max-lines` in `.oxlintrc.json`, with the
  exemptions above as overrides). It becomes an error once every feature is
  under budget; until then, never add a new warning.
- **When you edit a file already over budget, extract the part you touched**
  rather than growing it. Leaving it larger than you found it is not
  acceptable.
- Features are brought under budget one at a time (analytics first, 2026-12-06).
  Find the rest with
  `find src -name '*.ts*' -not -path '*/data/*' | xargs wc -l | sort -rn`.
  The split references: components `campaigns/components/campaign-form/`
  (`audience-step.tsx`, `template-selector.tsx`), pages
  `campaigns/pages/form.tsx` and `audience/pages/index.tsx`, the builder
  `automation/components/flow-automation/create-automations.tsx`, and services
  `campaigns/campaigns.service.ts` / `automation/automation.service.ts` (one
  `<feature>-<family>.service.ts` per API family, composed by the entry).

### 15.6 Naming

- **Files and folders: kebab-case** (`builder-issues.ts`,
  `flow-automation/nodes/trigger-node.tsx`).
- **One exported component per file**, PascalCase, matching the filename
  (`trigger-node.tsx` → `TriggerNode`).
- Services `<family>.service.ts`, hooks `use-<thing>.ts`, contracts named after
  the API family.
- An `index.ts` may re-export the files **of its own folder** (e.g.
  `components/flow-automation/nodes/index.ts`). The one feature-level
  `src/features/<f>/index.ts` is the feature's public entry (Section 15.9):
  named re-exports only, never `export *`, never the whole feature - see
  Section 7 on barrels.

### 15.8 Import paths and aliases

Aliases are defined once in `tsconfig.json` (Vitest reads them from there) and
enforced by `no-restricted-imports` in `.oxlintrc.json`.

| Alias              | Points at                     |
| ------------------ | ----------------------------- |
| `@/components/*`   | `src/shared/components/*` (shadcn `ui/` included: `@/components/ui/button`) |
| `@/hooks/*`, `@/layout/*` (the dashboard shell), `@/types/*`, `@/config/*`, `@/utils/*`, `@/services/*`, `@/providers`, `@/emails/*`, `@/fonts/*` | the same folder under `src/shared/` |
| `@/lib/*`          | `src/lib/*`                   |
| `@/<feature>`, `@/<feature>/*` | `src/features/<feature>` (one pair per feature: `@/audience`, `@/audience/contracts`, `@/auth/...`, `@/website/...`) |
| `@/*`, `@/app/*`, ... | anything else under `src/` |

- **Relative imports go up at most one level** (`./x`, `../x`). Anything
  further uses an alias; `../../` is a lint error.
- **Never** `@/features/...` (write `@/<feature>/...`), `@/shared/...`,
  `@/ui/...` or other retired aliases.
- **A new feature folder needs its alias pair** in `tsconfig.json`
  (`"@/<f>"` and `"@/<f>/*"`, above the `@/*` catch-all); without it `@/<f>`
  resolves to `src/<f>` and fails.
- **Barrels**: an `index.ts` may re-export its own folder when the members are
  light and server-safe. `@/components/common` is the example: icons
  (`Icon`, `hugeicon`), chain logos, empty states and `MarkdownLite` come from
  `import { Icon } from "@/components/common"`. Client components and modules
  with heavy deps or hooks (motion, react-query, the brand `Logo`, the
  command palette) stay out of
  barrels and are imported by path, so an icon import never drags them into a
  chunk. Files inside the barrel's own tree import by path, never through the
  barrel, to avoid cycles.

### 15.9 Feature boundaries

- **Services, contracts and components stay in the feature that owns them.**
  Moving a service to `src/shared` because a second feature calls it is the
  wrong fix: it still owns that feature's endpoint and data.
- **Other features import only from `@/<f>`, `@/<f>/client`,
  `@/<f>/contracts` or `@/<f>/catalog`.** The main entry is
  `src/features/<f>/index.ts`: named re-exports of exactly what other features
  use (`export { a } from "./x.service";`), never `export *`. Contract types
  come from the `@/<f>/contracts` barrel (Section 15.2). Do not add things nobody outside uses;
  add a line when a new cross-feature need appears. Client components are
  re-exported from a second entry, `@/<f>/client` (`client.ts`), so a
  service or hook import never drags a feature's component tree into a chunk
  (and a marketing-route import graph stays free of dashboard UI). It is
  deliberately not named `components`, which is the feature's own folder.
  A third entry, `@/<f>/catalog` (`catalog.ts`), exports only pure static
  data and pure functions over it (catalogs, logo maps, deep-link parsers):
  no hooks, React, services or axios anywhere in its import graph. It exists
  so marketing routes can read a feature's catalog without pulling app code;
  `src/features/integrations/catalog.ts` is the reference.
- **Within a feature**, import by path as before; never import your own
  feature's `index.ts` from inside it (that makes module-init cycles).
- **Domain-free code used by 2+ features lives in `src/shared`** (a
  localStorage hook, a pager, a formatter, a brand logo). If it carries a
  feature's endpoint, data or copy, it is not domain-free: it stays, and other
  features reach it through the owner's `index.ts`.
- **Lint enforces it**: the `onchain/feature-boundaries` rule
  (`tools/oxlint-plugin-onchain/`) derives the importing file's feature from its
  path and bans a deep path into any other feature (the bare entry, `client`
  and `contracts` stay allowed), and bans `@/features/...` everywhere. Mutual imports between two features are
  allowed through the entries but are a smell; break them by moving the shared
  piece to the owner or to `src/shared`.

### 15.7 Deciding where a new file goes

1. Does it talk to the API? → `<feature>/<family>.service.ts`, with its types in
   `<feature>/contracts/`.
2. Is it a pure function? → `<feature>/utils/`, with a colocated test.
3. Does it render? → `<feature>/components/<area>/`.
4. Is it React state or behavior (effects, handlers, derived data)? →
   `<feature>/hooks/`, even if only one component uses it (Section 16).
5. Is it a static value (options, limits, labels, config)? →
   `<feature>/constants/`.
6. Is it client state shared across distant components? →
   `<feature>/stores/` (zustand).
7. Do 2+ features need it? → `src/shared/` (or `src/lib/` if it is
   infrastructure).
8. None of the above? It probably belongs in the feature that already owns the
   concept - not at the root.

## 16. Component architecture (presentation vs logic)

Components render; hooks and utils think. A component file should read like a
description of the UI, not a program.

### 16.1 Presentation-only components

- **A component maps props and hook output to JSX.** Data fetching, mutations,
  effects, handlers with more than a line of logic, and derived data live in a
  custom hook (`<feature>/hooks/use-<thing>.ts`), even if only that one
  component uses it. Pure transforms (parsing, mapping, formatting,
  validation) live in `<feature>/utils/` with a colocated test.
- **Constants go in `<feature>/constants/`**: option lists, limits, labels,
  default values, column configs, copy maps. Nothing static is declared inside
  a component body, and nothing larger than a few lines sits at the top of a
  component file.
- **Small and single-purpose.** If a component needs a comment to explain a
  section of its JSX, that section is its own component. Prefer composition
  (children, slots) over boolean props that switch whole branches.

### 16.2 Types

- **No inline object types** for props, hook params or return values. Declare
  a named `interface` (`interface CampaignRowProps { ... }`) so it can be
  reused, extended and read at a glance. Inline is fine only for a trivial
  one-field callback parameter. The same goes for generic arguments
  (`useState<{ ... }>`, `Promise<{ ... }>`, `Array<{ ... }>`). Lint enforces
  it: `onchain/no-inline-object-types` flags any 2+ member literal in those
  positions.
- Types used by one component sit above it in the same file; types shared by
  2+ files go in `<feature>/types/` (UI/domain) or `<feature>/contracts/`
  (wire).
- **No duplicate declarations.** Never redeclare a type that already exists:
  import it, or derive it (`extends`, `Pick<>`, `Omit<>`,
  `Contract["items"][number]`). Two components with the same props shape share
  one interface. A prop that mirrors a backend field uses the contract type.
- Use `type X = { ... }` instead of an interface only where the value must be
  assignable to `Record<string, unknown>` (interfaces have no implicit index
  signature), with a comment saying so.

### 16.3 Avoid `useEffect`

An effect is for **synchronizing with something outside React** (a
subscription, a browser API, a non-React widget, analytics). Everything else
has a better tool:

| Instead of an effect that...           | Use                                       |
| -------------------------------------- | ----------------------------------------- |
| computes a value from props/state      | compute it in render, `useMemo` if costly |
| fetches data                           | React Query (Section 3)                   |
| reacts to a click/submit               | the event handler                         |
| resets state when a prop changes       | a `key` on the component                  |
| copies props into state                | read the prop directly                    |
| notifies a parent of a change          | call the parent's callback in the handler |

When an effect is truly needed, it is bounded (cleanup, abort), idempotent
under StrictMode double-invoke, and lives in a hook, not the component.

### 16.4 State: local, URL, store, server

Pick the narrowest home that works:

1. **Server state** → React Query. Never copy it into `useState` or a
   store.
2. **URL state** → search params for anything a user would expect to survive
   a reload, a back button or a shared link: filters, search, sort, active tab,
   pagination, selected item, open detail panel. Use **nuqs**
   (`useQueryState` / `useQueryStates`, adapter already mounted in
   `root-providers.tsx`) with typed parsers and `.withDefault(...)` so a bad
   URL falls back to defaults. Declare the parsers once in
   `<feature>/constants/` (import from `nuqs/server` so server code can share
   them) and wrap them in a `use-<thing>-params.ts` hook. Don't hand-roll new
   `useSearchParams` + `router.replace` pairs; migrate old ones when you touch
   them. Use `history: "replace"` for filters/search, `"push"` for navigation
   the back button should undo.
3. **Local `useState`** → ephemeral UI only: a hover, an open popover, an
   input's draft text. Keep it in the leaf that uses it. **At most one
   `useState` per component.** A second piece of state means the component is
   holding logic: move it into a `use-<thing>.ts` hook (state local to one
   subtree) or a zustand store (state several components read).
4. **zustand store** (`<feature>/stores/`) → complex client state shared by
   components far apart in the tree (a multi-step builder, an editor canvas),
   where prop drilling or a fast-changing context would re-render too much.
   Select narrowly: `useStore((s) => s.field)`, and wrap multi-field selectors
   in `useShallow` so a component re-renders only when its slice changes.
   Keep actions inside the store and export typed selector hooks. One store
   per concern, created with `create<State>()(...)`; never put server data in
   it.

**Prop drilling only where it is the natural shape.**

- **Allowed:** presentation settings handed to a child, like `size`,
  `variant`, `className`, `disabled`, a label or an icon. Passing a button
  its size through a wrapper is fine.
- **Not allowed:** carrying data, state or callbacks (records, ids, filters,
  selections, setters, `onX` handlers) through a component that doesn't use
  them, just to reach a deeper one.
- **The fix for drilled data:** read it where it is needed (a query, a store
  selector, a `use-<thing>-params.ts` hook for URL state), or compose with
  `children` / slots so the owner renders the leaf directly.
- **Keep prop lists short:** a component taking 8+ props is usually doing two
  jobs.

### 16.5 No duplication, no needless complexity

- **Search before you write.** Check `src/shared/`, the feature's `utils/` and
  `hooks/`, and shadcn/ReUI before building a helper or component. Logic or
  JSX copied a second time gets extracted.
- **Simplify when you touch it.** Flatten nested conditionals with early
  returns, replace boolean soup with a discriminated union or a lookup map,
  delete dead state and unused props. The simplest code that is correct and
  typed wins; don't add abstraction for a hypothetical second caller.
