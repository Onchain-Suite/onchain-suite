/**
 * Browser Sentry only reports errors thrown from our own bundles. Next.js
 * serves every client chunk from /_next/static/, on every host (app, staging,
 * per-org subdomains, Vercel previews, localhost), so the path is the test.
 *
 * Sentry checks the file of the frame the error was thrown in. Anything else
 * is dropped before it is sent: browser extensions (chrome-extension://),
 * third-party tags (gtag, Clarity, Databuddy), and crawlers that evaluate the
 * page in a non-browser runtime, whose frames read `<script>` and
 * `ext:core/01_core.js` (seen 2026-12-04 from a Deno-based bot posing as
 * Chrome 145). An event with no file to check is still sent.
 */
export const SENTRY_ALLOW_URLS: RegExp[] = [/\/_next\/static\//];
