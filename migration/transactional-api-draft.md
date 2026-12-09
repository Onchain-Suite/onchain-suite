# Transactional: endpoints the 2.7 layout needs (draft, 2026-12-09)

The Transactional page follows the 2.7 demo (onchainsuite.onchainsuite.workers.dev/transactional):
tabs for Templates, Triggers, Message log and Settings, with a page-wide Live/Test switch. Most of
it runs on the Email API that is already served on staging (`src/modules/emails-api/API.md`). This
file lists what the backend still needs to add.

Every item is additive. The frontend detects each one by an optional field or a route that answers,
and until then shows the control as not available yet, so the backend can ship them in any order.
All routes below take the same auth as the existing `/emails/*` routes: an `sk_` key, or a dashboard
session with `x-org-id`. Dashboard writes need `OWNER`/`ADMIN`/`EDITOR`, the same as templates.
Responses use the usual `{ success, data }` envelope.

## Already served (no work)

- Templates: CRUD, publish, versions, validate, `POST …/test` (dashboard, sends to an active
  member).
- `GET /emails` with `environment=live|test`, `status`, `wallet`, `created_after`/`created_before`,
  `tag`. List rows carry `template_id` and `template_version`.
- `GET /emails/:id`, reschedule, cancel, `POST /emails/otp`.
- `GET`/`PATCH /emails/settings` (`body_retention_days`, `log_retention_days`).

## T1. Template list rows say what the table shows

`GET /emails/templates` rows add:

| Field                     | Type    | Meaning                                                                                                   |
| ------------------------- | ------- | --------------------------------------------------------------------------------------------------------- |
| `has_html`                | boolean | The draft has an HTML part.                                                                               |
| `has_text`                | boolean | The draft has a plain-text part.                                                                          |
| `has_unpublished_changes` | boolean | The draft differs from `latest_version`. Always false when there is no version.                           |
| `sent_30d`                | number  | Live emails by this template that went out (`sent`, `delivered`, `partially_failed`) in the last 30 days. |

The frontend shows the Format, Version and "Sent · 30 days" columns only once these fields appear.

## T2. Preheader and notice class

Two new fields on a template's draft and on every version (create, patch, get, versions, validate):

- `preheader: string | null`. This is the inbox preview line. It renders like the subject (one line,
  tags allowed) and is emitted as a hidden first element of the HTML part.
- `notice: "required" | "optional"`, default `"required"`.
  - Required notices are receipts, codes and security alerts, which always send.
  - Optional notices are factual updates a person may turn off. An optional send to a contact who
    opted out of optional notices ends with recipient status `opted_out` and sends nothing.
  - Store the opt-out on the contact as `transactional_optional_opt_out: boolean`, so a later
    preference page can set it.
  - Neither kind ever reads marketing unsubscribes.

## T3. Layouts

Layouts are shared HTML that wraps a template's HTML part. A layout holds `{{{ content }}}` exactly
once, which is where the template's HTML goes.

| Route                        |                                                                                                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /emails/layouts`        | `{ data: [{ id, name, html, used_by, created_at, updated_at }] }`, at most 100, newest first. `used_by` counts live templates whose draft uses it. |
| `POST /emails/layouts`       | `{ name, html }` → `201` layout. Returns `422 VALIDATION_FAILED` (`details.field = "html"`) without exactly one `{{{ content }}}`.                 |
| `PATCH /emails/layouts/:id`  | `{ name?, html? }` → `200` layout.                                                                                                                 |
| `DELETE /emails/layouts/:id` | `200 { id }`. Templates that used it fall back to their HTML as it is.                                                                             |

A template draft gains `layout_id: string | null`. Publishing freezes the layout's HTML into the
version, so editing a layout later never changes a published version. Validate and send render
`layout.html` with the template's HTML in the slot, then fill tags. The layout may use the same
tags.

## T4. Filter the log by template

`GET /emails` accepts `template=<id or alias>`. It matches `template_id`, and an alias resolves to
its id. An unknown template returns an empty page, not a 404. Today the parameter is refused with
`422 VALIDATION_FAILED` (`details.field = "template"`), which is how the frontend detects support.

## T5. Settings: tracking and sandbox

`GET`/`PATCH /emails/settings` gains two fields:

| Field                | Default | What it does                                                                                                                                                                                                        |
| -------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `track_opens_clicks` | `false` | When true, live template and API sends get open pixels and click rewriting, and `email.opened` / `email.clicked` webhooks and timeline events. One-time codes (`kind=otp`) are never tracked.                       |
| `sandbox`            | `false` | When true, live keys are accepted, checked and logged like a test key: nothing goes to the provider, nothing is billed, and recipients move to a simulated status. Shown on `GET /emails/:id` as `sandboxed: true`. |

Changing either needs an OWNER or ADMIN, like retention. The frontend shows these switches only when
`GET` returns the field.

## T6. Simulator addresses

`GET /emails/simulator` returns `200 { delivered, bounced, complained, suppressed }`. Each value is
an address at a reserved domain, for example `delivered@simulator.onchainsuite.com`.

Mail to these addresses never reaches a provider, from either key type. It plays out that outcome on
the timeline and in the webhooks, and it does not count toward the daily cap, billing, or the
complaint and bounce rates. `POST /emails/templates/:id/test` also accepts them as `to`, alongside
team members.

## T7. Chain triggers

Send a published template when an indexed contract emits an event for a wallet linked to a contact.

Trigger object:

```json
{
  "id": "trg_…",
  "template_id": "cm4t…",
  "contract_id": "…",
  "contract_name": "Vault",
  "chain": "base",
  "event": "Deposit",
  "min_amount": "100",
  "token": "USDC",
  "active": true,
  "created_at": "…"
}
```

| Route                                |                                                                                                                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /emails/triggers`               | `{ data: Trigger[] }`                                                                                                                                                    |
| `POST /emails/triggers`              | `{ template_id, contract_id, event, min_amount?, token? }` → `201`. `422` if the template is unpublished, or the event is not in the contract's indexed ABI.             |
| `PATCH /emails/triggers/:id`         | `{ active }` → `200`. While paused, events are not queued.                                                                                                               |
| `DELETE /emails/triggers/:id`        | `200 { id }`                                                                                                                                                             |
| `POST /emails/triggers/:id/simulate` | `{ wallet, amount?, final? }` → `202 { ids: string[] }`. Runs the trigger as if the event happened and writes the emails as `environment: "test"`. Nothing is delivered. |

`contract_id` is `<chain>:<lowercased address>` of a contract already in the project's indexed
contracts (project settings `contractAddresses`), so no new contract registry is needed.

Sending rules:

- A trigger sends only after the chain's finality depth.
- It sends once per (tx hash, log index); the send-once key reuses the idempotency machinery.
- A reorg before finality cancels the send.
- The send goes only to the email the wallet's owner shared with the workspace. With no shared
  email, the recipient status is `no_email` and nothing is sent.
- Each email a trigger sends carries the tags `kind=chain_trigger`, `trigger=<id>`, `event=<event>`
  and `contract=<contract_name>`, so the Message log can say which trigger sent it.
- The trigger's template variables include the event's arguments, `chain`, `tx_hash`, `amount`,
  `token` and `wallet`.
- The email's tags include `kind=chain_trigger` and `trigger=<id>`.
- `GET /emails/:id` adds
  `chain_event: { chain, contract, event, tx_hash, log_index, amount, token }`.

## Order that unblocks the most

1. T4: the template filter, which is a small change.
2. T1: the list fields.
3. T5: the settings fields.
4. T6: simulator addresses.
5. T2: preheader and notice.
6. T3: layouts.
7. T7: chain triggers, the largest item, which reuses the contract indexer.
