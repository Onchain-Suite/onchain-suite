# ReUI components (vendored)

Components copied from the [ReUI](https://reui.io) registry, **radix-nova** build
(Radix primitives, matching the rest of our UI). They are kept as ReUI ships
them so they can be upgraded from upstream, which is why this folder is
excluded from ESLint and from the 400-line file budget.

## What is here

`data-grid/`, copied 2026-12-02 from `https://reui.io/r/styles/radix-nova/data-grid.json`:
`data-grid`, `data-grid-table`, `data-grid-table-virtual`, `data-grid-pagination`,
`data-grid-column-header`, `data-grid-column-visibility`, `data-grid-column-filter`,
`data-grid-i18n`.

Added 2026-12-03 for the Audience contacts grid (drag-and-drop columns):
`data-grid/data-grid-table-dnd` (needs `@dnd-kit/core`, `@dnd-kit/sortable`,
`@dnd-kit/utilities`) and `frame` (the bordered panel the premium blocks sit in).

Added 2026-12-09 for the connect dialogs: `alert` and `badge`. `badge` maps
ReUI's `text-<state>-foreground` to `text-<state>`, because our theme's
`--color-<state>` is already the readable text tone and has no `-foreground`.
`@/components/ui/badge` stays for existing call sites; new state badges use
this one for its `-light` and `-outline` variants.

Added 2026-12-10 for the Integrations cards: `icon-tile`. Its `elevated`
variant is the icon box the `card-30` stat tiles draw by hand, so the cards
use it instead of copying those classes. The Integrations stat tiles follow
`card-30`; the catalog cards follow `card-30` with `card-16`'s dotted header
(see `@/components/common/dot-field`).

Left out on purpose, add them only when a table needs them:

- `data-grid-table-dnd-rows`: row drag and drop.
- `data-grid-scroll-area`: would add `@base-ui/react`. Wrap the table in an
  `overflow-x-auto` container instead.
- `data-grid-cell-selection`: spreadsheet-style cell ranges.

## Adaptations (the only edits)

- ReUI's `IconPlaceholder` is replaced by our Hugeicons `Icon`, using the
  `hugeicons` name ReUI gives each placeholder.
- `cn` comes from `@/lib/utils`; ReUI's badge is swapped for `@/components/ui/badge`.
- Premium blocks (`data-grid-advanced-1` and friends) are not vendored whole:
  their demo data, filters and sheets are rebuilt per table from our cells.
  `features/audience/components/contacts-table` follows `data-grid-advanced-1`
  (frame, KPI band, toolbar, in-cell bars) with `data-grid-drag-drop-3`'s
  draggable headers.
- Em dashes in comments are replaced with hyphens (frontend house rule).

`@/components/ui/spinner` was added for the grid; it is ours, not vendored.

## Requirements

`@tanstack/react-table` 9 and `@tanstack/react-virtual` 3.

## Keeping our look

Style a grid through `tableLayout`, `tableClassNames` and each column's
`meta.headerClassName` / `meta.cellClassName` with our theme tokens, not by
editing these files. `features/audience/components/contacts-table` is the
reference.

## Installing more ReUI items

`components.json` has an `@reui` registry pinned to the **radix-nova** style.
Do not switch it to ReUI's `{style}` placeholder: our style is `new-york`,
which ReUI redirects to its Base UI build. Premium items need
`REUI_LICENSE_KEY` in `.env.local`. Install into this folder and keep the
existing `@/components/ui/*` files: say no when the CLI offers to overwrite
them, since ours carry the app's look.

## Upgrading

Re-fetch the same files from the registry (`radix-nova` style) and re-apply
the adaptations above. The edits are mechanical; with the ReUI MCP
connected, an agent can do it.
