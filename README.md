# mark-ryan-io

Personal website for Mark Ryan, built with Vue and Vite. Public pages are rendered
to HTML at build time and hydrated for theme controls and forms. Navigation uses
native links, so deep links, browser history, and content work without a custom SPA
router. Vercel is the primary hosting target; Express runs the same APIs locally.

## Setup

Use the Node 22 version in `.nvmrc` / `.node-version`:

```sh
nvm install
nvm use
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://127.0.0.1:3000`. This command runs Vite and both API handlers in one
process. `.env.local` is loaded by Node and is ignored by Git. Never prefix private
credentials with `VITE_`. Set `APP_PORT` to choose another local port.

## Build and verification

```sh
npx playwright install chromium firefox webkit
npm run check
npm start
```

`check` runs non-mutating lint, Node tests, the prerendered production build, and
browser tests in Chromium (desktop/mobile), Firefox (desktop), and WebKit
(mobile emulation). `npm start` serves `dist` and
the APIs; build first.

Other commands:

- `npm run lint:fix`: explicitly apply lint fixes.
- `npm test`: isolated validation, mail, rate-limit, calendar, and client tests.
- `npm run test:coverage`: run those tests with line/branch/function coverage for
  `server/*.js` and `src/lib/*.js`. This report does not measure Vue components or
  the Express entry point; browser tests exercise those separately.
- `npm run test:e2e`: browser checks against an existing production build on port 3100. Provider responses are mocked; tests never send email.
- `npm audit`: inspect current dependency advisories.
- `node scripts/social-preview.js`: regenerate the checked-in social preview PNG
  from its HTML source (requires Playwright Chromium).

To run one browser project during development:

```sh
npm run test:e2e -- --project=desktop
npm run test:e2e -- --project=firefox
npx playwright show-report
```

Browser tests have fixed locale/timezone settings, freeze time for date-sensitive
cases, and clear mail/Redis credentials from the test-server environment. Tests
cover pending submissions, retries, retained input, provider outages, native
validation, winter/summer timezone conversion, no-JavaScript content, navigation,
metadata, and accessible form feedback. Page accessibility checks are separate
per route so failures identify the affected page. Mobile projects emulate devices;
they do not replace testing on physical phones.

Node tests cover field and timestamp boundaries, impossible dates, oversized
UTF-8 requests, rate-limit expiry and outages, recipient restrictions, timeout
cancellation, privacy of errors/logs, and calendar line folding and date rollover.
No external email or Redis services are called by these tests.

GitHub Actions runs checks and dependency auditing on pushes and pull requests.
On failure it retains the HTML report, traces, and screenshots for seven days.
Tests parse calendar output using ICAL.js; actual client imports are a release
check, not implied by parser tests.

## Forms and required deployment configuration

Configure these server-only variables in Vercel for production and preview:

| Variable                   | Purpose                                       |
| -------------------------- | --------------------------------------------- |
| `RESEND_API_KEY`           | Email provider credential                     |
| `CONTACT_TO_EMAIL`         | Fixed destination for enquiries               |
| `CONTACT_FROM_EMAIL`       | Sender on a Resend-verified domain            |
| `UPSTASH_REDIS_REST_URL`   | Shared Redis REST endpoint for rate limiting  |
| `UPSTASH_REDIS_REST_TOKEN` | Redis credential with EVAL/INCR/EXPIRE access |

**Before deployment, provision the Redis variables.** Hosted forms fail closed
with a friendly 503 if rate-limit configuration or the service is unavailable.
No external account or database is provisioned by this repository. Local
non-production development uses a process-local fallback. For standalone Express
hosting set `NODE_ENV=production`; the server binds to loopback for use behind a
local reverse proxy. It uses socket addresses for rate limiting, so a reverse
proxy setup needs a deliberate trusted-client-IP policy before public use.

Both endpoints accept JSON only, limit payloads to 16 KiB, validate types and
lengths, reject cross-site browser submissions, and check a hidden honeypot field.
The shared limit is five attempts per IP per ten minutes across both forms. Redis
stores an HMAC-derived identifier with a ten-minute expiry, not a raw IP address.
On Vercel only the platform-owned `x-vercel-forwarded-for` header is trusted.
Honeypots and per-IP limits reduce abuse but do not prevent distributed bot traffic;
monitor usage and tune platform firewall controls if necessary.

Submissions include a UUID and timestamp. Identical retries keep the same provider
idempotency key and payload, including calendar bytes. Resend deduplicates these
keys for 24 hours. Do not retry expired submissions indefinitely. Provider calls
have a ten-second timeout. Public errors never include provider bodies or private
configuration; logs record only a status/error code, not enquiry content.

Booking requests suggest a future time within the next year. The UI shows the
browser timezone and sends UTC. The owner receives a one-hour, tentative `.ics`
calendar note (no scheduling `METHOD` or attendees), not an invitation impersonating
the visitor.
The owner replies by email to confirm a suitable time; the site does not check
availability or send a confirmation to the visitor automatically.

## Pages, search, and deployment

`src/routes.js` defines public pages and production metadata. The build writes
`dist/<route>/index.html`, a real `404.html`, sitemap, and robots file. Vercel
rewrites are limited to known page routes so `/api/*` and missing assets never
fall through to homepage HTML. `/blog` temporarily redirects to `/about` while
Insights has no published articles.

Canonical and social URLs use `https://mark-ryan.io`. Vercel preview builds contain
`noindex, nofollow` metadata and a disallowing robots file. Keep Vercel's preview
indexing protection enabled as well; do not promote a preview-built artifact to
production without rebuilding with `VERCEL_ENV=production`.

Before release, verify a preview deployment's direct page visits, redirects,
404s, API JSON responses, environment variables, and rate-limit behavior. Perform
one explicitly authorized real delivery check and import its calendar note in
representative calendar clients. Automated local tests cannot confirm provider
account setup or hosted routing.

## Content still requiring owner input

Verified credentials, approved professional links, and anonymized case-study
outcomes have not been supplied. Existing factual claims are retained; no new
achievements are invented. Add this evidence when approved. See
[MAINTENANCE_PLAN.md](MAINTENANCE_PLAN.md) for implementation status and outstanding
release checks.

## Provider references

- [Resend idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys)
- [Upstash Redis REST API](https://upstash.com/docs/redis/features/restapi)
- [Vercel request headers](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for)
