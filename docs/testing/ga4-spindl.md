# Test plan: Google Analytics 4 and Spindl sources

Last checked against the code on 2026-12-10 (onchain-backend branch
`feat/ga4-spindl-sources`, onchain-suite branch `feat/ga4-spindl-sources`).
Run it on **staging** with a throwaway workspace. Use no production data and
commit no real key anywhere.

## What each source does

| | GA4 | Spindl |
| --- | --- | --- |
| How data arrives | We pull: Data API `runReport` with a service account | They push: `POST /integrations/spindl/attributions` with an `sk_` key |
| Why | GA4 has a read API | Spindl has no read API and no outbound webhooks, only a dashboard and a daily export from their team |
| Matched on | The wallet the site sends to GA4 as a custom dimension | The `address` field of each row |
| Lands on the contact as | `ga4FirstSource`, `ga4FirstMedium`, `ga4FirstCampaign`, `ga4FirstSessionDate`, `ga4Sessions`, `ga4SessionsWindowDays` | `spindlReferrer`, `spindlReferralCode`, `spindlCampaign`, `spindlSource`, `spindlMedium`, `spindlLink`, `spindlAttributedAt`; referrers get `spindlIsReferrer` |
| Event in the timeline | `ga4.attribution` (history: starts no Loop) | `spindl.attribution`, `spindl.referrer` (live rows start Loops, `history: true` rows do not) |
| Schedule | Every 6 hours, plus Sync now | Whenever rows are posted |
| Freshness | GA4 is 24 to 48 hours behind | As soon as posted |

Neither source creates contacts from email, and neither reads an email.

## 1. Accounts and access (minimal roles)

### GA4

1. **A GA4 property for testing.** Create a new property in a test Google
   Analytics account (Admin → Create → Property), with a Web data stream
   pointing at a test site you control (a local page served over a tunnel,
   or a staging page). Note the **property ID** (Admin → Property details: a
   number such as `412345678`, not the `G-` measurement ID).
2. **Reporting identity: Device-based** (Admin → Data display → Reporting
   identity). With Blended, Google applies data thresholds to small
   properties and the report can come back with rows withheld.
3. **A Google Cloud project** with the **Google Analytics Data API** enabled
   (APIs and services → Library → "Google Analytics Data API" → Enable).
4. **A service account** in that project with **no project roles** (none are
   needed). Keys → Add key → JSON. Keep the file out of every repo.
5. **Viewer on the property, nothing more.** GA4 Admin → Property access
   management → Add users → the service account's `client_email` → role
   **Viewer**. Do not give it Editor or Admin.
6. Two negative fixtures for later: a second service account that is **not**
   added to the property, and the first key **after** you disable it (do this
   last).

### Spindl

Spindl has no sandbox or read API to test against. What you need:

1. A workspace secret key from Integrations → API: one `sk_test_` key (dry
   run, stores nothing) and one `sk_live_` key on the **staging** workspace.
   Write scope is enough.
2. Optional, for an end-to-end feel: a Spindl test campaign link
   (`https://spindl.link/...`) or any page that reads `?ref=` with
   `getReferrerCode()` from the Spindl SDK. The SDK only identifies the
   visitor in Spindl; it does not send to us, so the row is posted by you
   (step 3.2) or by the customer's app.

## 2. Putting test data in

### GA4: send a wallet as a user property

On the test site, after the wallet connects, set the wallet as a user property
**before** the next event is sent:

```html
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXX', { debug_mode: true });

  // Call this when the wallet connects.
  function onWallet(address) {
    gtag('set', 'user_properties', { wallet_address: address.toLowerCase() });
    gtag('event', 'wallet_connected');
  }
</script>
```

Then in GA4 Admin → Custom definitions → **Create custom dimension**:
scope **User**, user property `wallet_address`, any display name. Its API
name becomes `customUser:wallet_address`, which is our default. A custom
dimension only collects data **from the moment it is created**, so create it
before generating traffic.

Generate traffic with `utm_` parameters so first touch is not just `(direct)`:

- `https://your-test-site/?utm_source=testsrc&utm_medium=email&utm_campaign=ga4-test`
  in a fresh incognito window, connect wallet A.
- A second fresh window with `?utm_source=x&utm_medium=social&utm_campaign=launch`,
  connect wallet B.
- A third window with no UTM and no wallet (this one must be ignored).

Check it arrived: Admin → **DebugView** shows the events within seconds and
the `wallet_address` user property on the device. DebugView is not the Data
API: `runReport` only has the rows after GA4 processes the day, usually 24
to 48 hours later. To confirm sooner, use the Realtime report or the realtime
API (step 4.1), which has the last 30 minutes.

### Spindl: rows to post

Use test wallets you control or obviously fake ones (`0x1111...`), never
customer wallets. A full row:

```json
{
  "attributions": [
    {
      "address": "0x1111111111111111111111111111111111111111",
      "referrerAddress": "0x2222222222222222222222222222222222222222",
      "referralCode": "qa-ref",
      "campaign": "QA campaign",
      "source": "x",
      "medium": "social",
      "link": "https://spindl.link/qa",
      "attributedAt": "2026-12-01T10:00:00Z"
    }
  ]
}
```

Only `address` is required, plus at least one of `referrerAddress`,
`referralCode`, `campaign`, `source`, `medium`, `link`.

## 3. Connect steps

### 3.1 GA4

1. Integrations → Sources → **Google Analytics 4**. The card reads
   "Available" (it read "Not available yet" before this change).
2. Paste the property ID, paste the **whole** JSON key file, leave the wallet
   dimension and days blank (defaults `customUser:wallet_address`, 90).
3. Connect. Expected: "Connected", the label `GA4 property <id>`, and under
   it a line such as "2 wallets active on the site in the 30 minutes before
   connecting." (or the "No wallet was active..." line on a quiet site).
4. Verify the stored config:

   ```bash
   curl -s "$API/organization/connections" -H "Cookie: $SESSION" -H "x-org-id: $ORG" \
     | jq '.data[] | select(.connector=="ga4") | {verified, config}'
   ```

   `config` has `propertyId`, `walletDimension`, `lookbackDays`,
   `serviceAccountEmail`, `realtimeWallets`, `checkNote`. It never contains
   the key.

### 3.2 Spindl

1. Integrations → Sources → **Spindl**. It shows the ingest URL, the
   `Authorization: Bearer sk_live_...` header and an example body, with
   copy buttons. There is no form and no Connect button: there is nothing
   to store.
2. Dry run with the test key:

   ```bash
   curl -s -X POST "$API/integrations/spindl/attributions" \
     -H "Authorization: Bearer $SK_TEST" -H "Content-Type: application/json" \
     -d @spindl-row.json
   ```

   Expected **202** with `"test": true` and `attributed: 1, referrers: 1`.
   Nothing is stored.
3. The same call with the live staging key: `"test": false`, `attributed: 1`,
   `referrers: 1`. Post it again: `attributed: 0, alreadyRecorded: 1`.

## 4. What a successful sync shows

### 4.1 GA4

1. Before the day is processed, confirm GA4 has the wallets via realtime:

   ```bash
   # with an access token for the service account (gcloud or oauth2l)
   curl -s -X POST \
     "https://analyticsdata.googleapis.com/v1beta/properties/$PROPERTY:runRealtimeReport" \
     -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
     -d '{"dimensions":[{"name":"customUser:wallet_address"}],"metrics":[{"name":"activeUsers"}]}'
   ```

2. After 24 to 48 hours, press **Sync now** on the GA4 source. The run panel
   shows Read (wallets), **Updated**, Already here, Skipped, then "Up to
   date."
3. The run on the server:

   ```bash
   curl -s "$API/organization/integrations/runs/ga4" -H "Cookie: $SESSION" -H "x-org-id: $ORG" | jq .data
   ```

   `state: "completed"`, `totals.scanned` = wallets read, `totals.rows` =
   report rows, `totals.updated` = wallets written, `totals.rowsWithoutWallet`
   counts the visitor with no wallet.
4. The contact:

   ```bash
   curl -s "$API/audience/profiles?q=0x1111" -H "Cookie: $SESSION" -H "x-org-id: $ORG" | jq '.data'
   ```

   Wallet A has `ga4FirstSource: "testsrc"`, `ga4FirstMedium: "email"`,
   `ga4FirstCampaign: "ga4-test"`, a `ga4FirstSessionDate`, `ga4Sessions` and
   `ga4SessionsWindowDays: 90`. Its timeline has one `ga4.attribution` event.
   No Loop was started by it.
5. **Incremental:** press Sync now again without new traffic. `updated: 0`,
   `alreadySynced` equals the wallet count. Add a session for wallet A, wait
   for processing, sync: only wallet A is updated.
6. The connection config now has `syncedFromDate`, `syncedThroughDate`,
   `syncedAt`.
7. Schedule: on the worker the 6-hourly job starts a `ga4` run per verified
   org. Check the worker log for `scheduled ga4 sync: n/n orgs`.

### 4.2 Spindl

1. The referee (`0x1111...`) has `spindlReferrer`, `spindlReferralCode`,
   `spindlCampaign`, `spindlSource`, `spindlMedium`, `spindlLink`,
   `spindlAttributedAt`, and a `spindl.attribution` event.
2. The referrer (`0x2222...`) exists as a contact with
   `spindlIsReferrer: true` and one `spindl.referrer` event, however many
   rows name it.
3. A Loop with the trigger "event `spindl.attribution`" enrolls the referee
   for a live post and does **not** enroll for a post with `"history": true`.
4. Segment "who did `0x2222...` refer": filter contacts on attribute
   `spindlReferrer` equals `0x2222...`. That count is how many the referrer
   brought; it is not stored as a number on the referrer.

## 5. Failure cases

Every message below is what the customer sees. None may contain the key, a
token or a Google URL.

### GA4 connect

| Do this | Expect |
| --- | --- |
| Property ID `G-XXXXXXX` | "That is a measurement ID (G-…). Use the numeric Property ID..." |
| Property ID `abc` | "Property ID is a number, e.g. 412345678..." |
| Paste half the JSON | "not valid JSON" |
| Paste an OAuth client file (`"type": "authorized_user"`) | "not a service account key" |
| Disabled or deleted key | "Google rejected the service account key. It may have been deleted or disabled..." |
| Second service account, not added to the property | Names its `client_email` and asks to add it as a **Viewer** |
| Data API not enabled in the project | Names the Cloud project and asks to enable the Google Analytics Data API |
| Property ID that does not exist | "GA4 property not found..." (Google may answer with the access message instead, since it does not reveal properties the account cannot see) |
| Dimension not registered yet, or a typo (`wallet_adress`) | "Property ... has no custom dimension customUser:wallet_adress" and lists up to 5 that exist |
| Days to read `0` or `400` | "Days to read must be a whole number from 1 to 365." |

### GA4 runs

| Do this | Expect |
| --- | --- |
| Remove the service account's access after connecting, then Sync now | Run fails once with the access message; the source flips to "didn't accept this credential" (connection marked invalid) and the scheduler skips it |
| Quota (hard to trigger by hand; covered by unit tests) | The client waits 2s, 6s, 15s on 429 `RESOURCE_EXHAUSTED`; then the slice fails and the run retries it at 5s, 20s, 60s from the same cursor. The connection is not marked invalid |
| No row has a wallet (dimension registered after the traffic) | Run completes with 0 wallets and the note "No row in this window carried a wallet in customUser:wallet_address..." |
| A wallet value that is an email or junk | Counted in `skipped`; never stored |

### Spindl

| Do this | Expect |
| --- | --- |
| No `Authorization` header, or a revoked key | **401** |
| Empty body or `{ "attributions": [] }` | **400** `Send { "attributions": [ ... ] } with at least one row.` |
| 101 rows without `history`, or 1,001 with it | **400** "At most 100 rows a request..." / "At most 1000 rows a request." |
| A row with `address: "alice@example.com"` | 202, that row in `rejected` with its index and "address must be a wallet address." |
| `referrerAddress` equal to `address` | Rejected: "A wallet cannot refer itself." |
| A row with only `address` | Rejected: needs at least one attribution field |

## 6. Data latency

- **GA4 Data API (`runReport`)**: a day is typically complete 24 to 48 hours
  later. The sync reads a rolling window ending today, so late-arriving days
  are picked up on later runs automatically.
- **GA4 Realtime API**: the last 30 minutes; used once at connect for the
  "wallets active" note, not for sync.
- **DebugView**: seconds, but only devices in debug mode, and not readable by
  the Data API.
- **Custom dimensions** are not retroactive: traffic before the dimension was
  created has no wallet.
- **Spindl**: as soon as the row is posted. Spindl's own export is daily.

## 7. Unit tests (no network)

- Backend: `npx jest src/common/google/analytics src/modules/integrations/ga4
  src/modules/integrations/spindl src/modules/connections/connectors/sources/attribution
  src/modules/integrations/runs src/modules/integrations/integration-sync.scheduler.spec.ts`.
  `fetch` is mocked; the RSA key is generated per run.
- Frontend: `bunx vitest run src/features/integrations`.
