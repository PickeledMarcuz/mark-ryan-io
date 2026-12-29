# Website maintenance plan

Review date: 28 December 2026

Implementation updated: 28 December 2026. Checked items are implemented in this
branch; they do not imply a production deployment. Remaining external validation
and owner-supplied content are listed below. Original effort estimates are kept
for reference.

## 1. Dependencies and delivery reliability — high priority

- [x] **Refresh dependencies and lockfile (small).** Update compatible releases
      of Vite, Vue and its compiler, linting tools, and server dependencies. Review
      transitive advisories separately from production exposure. Avoid unrelated
      major-version migrations. Run a fresh audit after updating.
- [x] **Standardize the supported runtime (small).** Align local development,
      CI, and hosting with the declared Node version; verify a clean installation.
- [x] **Make page routes work on direct visits (small).** Configure Vercel SPA
      rewrites while preserving API and asset routes. Verify refreshes on every page
      and deliberate handling of unknown URLs.
- [x] **Align local and deployed API behavior (medium).** Choose and document a
      development workflow that runs both the frontend and contact functions.
      Resolve the current static-only `npm start` behavior.

Acceptance: clean installation, lint, and build pass on the supported runtime;
page refreshes work; API requests reach handlers rather than the SPA fallback.

## 2. Contact and booking reliability — high priority

- [x] **Share server-side validation (medium).** Validate input types, email
      format, and field lengths; reject invalid or oversized values rather than
      silently truncating them. Require a valid future booking time.
- [x] **Protect public forms from abuse (medium).** Add request-size limits,
      deployment-appropriate rate limiting, and bot protection. Define predictable
      responses for rejected requests.
- [x] **Improve delivery errors (small).** Add an email-provider timeout, keep
      provider diagnostics in server logs, and return safe, useful public messages.
      Handle non-JSON responses and network failures in the frontend.
- [x] **Prevent accidental duplicate delivery (medium).** Keep client submission
      guards and introduce an appropriate server-side deduplication strategy.
- [x] **Clarify booking semantics (small).** Use “Request an introductory call,”
      show the visitor's timezone, and explain that a preferred time requires
      confirmation. Match success messages to actual behavior.
- [ ] **Correct and verify calendar output (medium).** Review escaping, line
      folding, organizer/attendee semantics, and description newlines. Verify UTC
      conversion and imports in representative calendar clients.
- [x] **Rewrite contact copy (small).** Explain what visitors can expect after
      submitting instead of describing backend implementation or email concealment.

Acceptance: automated handler tests cover invalid input, past dates, successful
delivery, provider rejection, and timeout without sending real email. A controlled
end-to-end check verifies delivery and calendar import before release.

## 3. Navigation and accessibility — medium priority

- [x] **Centralize routing (medium).** Evaluate Vue Router against a small shared
      router implementation. Remove duplicated navigation interception, update
      same-page hash URLs, handle back/forward navigation and unknown routes, and
      replace fixed-delay scrolling with rendering-aware behavior.
- [x] **Support keyboard and assistive-technology navigation (small).** Add a
      skip link, active-link semantics, route-change focus management, and live form
      status announcements.
- [x] **Respect motion preferences (small).** Apply reduced-motion handling to
      transitions and scripted scrolling.
- [x] **Check responsive layouts and themes (medium).** Verify keyboard focus,
      contrast, form states, header wrapping, and anchor visibility beneath the
      sticky header on mobile and desktop in both themes.
- [x] **Harden theme initialization (small).** Validate stored preferences and
      tolerate unavailable storage; minimize incorrect-theme flashing on load.

Acceptance: keyboard-only navigation works, form results are announced, browser
history and anchors behave consistently, and mobile layouts have no horizontal
overflow or obscured targets.

## 4. Content and discoverability — medium priority

- [x] **Replace placeholder Insights content (medium).** Publish substantive
      articles with working destinations or temporarily remove the section from
      navigation. Remove internal planning language from public copy.
- [ ] **Add evidence of experience (medium; owner input required).** Use approved
      case studies, outcomes, credentials, and professional links. Do not invent
      achievements or publish confidential client information.
- [x] **Make services concrete (medium).** Reduce repeated positioning copy and
      describe engagement deliverables, intended audiences, and a clear next step.
- [x] **Prerender public routes (medium).** Evaluate a lightweight approach that
      retains Vue and produces useful initial HTML and route-specific metadata.
- [x] **Improve search and sharing metadata (small).** Add a sitemap and social
      preview image; keep canonical URLs on the production domain and define preview
      deployment indexing behavior.

Acceptance: published cards lead to real content; each public route has distinct
initial HTML and metadata; claims and case studies have owner approval.

## 5. Maintainability and regression checks — medium priority

- [x] **Remove unused Vue 2/Vuex scaffolding (small).** Delete the unused store
      after confirming no consumers remain.
- [x] **Retire obsolete deployment artifacts (small).** Review the setup script,
      Procfile, commented Azure workflow, and Express server against the chosen
      hosting workflow; remove unused paths and dependencies.
- [x] **Separate lint checks from fixes (small).** Make `lint` non-mutating and
      provide a separate `lint:fix` command.
- [x] **Add CI checks (medium).** Run clean installation, lint, build, targeted
      API tests, and navigation/form smoke tests on pull requests.
- [x] **Update development documentation (small).** Document runtime setup,
      frontend/API startup, environment variables, verification, and deployment.

Acceptance: CI verifies the critical flows, documented setup is reproducible,
and the repository has one clear supported deployment path.

## Implementation decisions and remaining release work

- Public routes are prerendered Vue pages with native navigation. This replaces
  the handwritten SPA router without adding a router dependency. Native document
  navigation handles history and focus; skip and booking anchors are focusable.
- Vercel has explicit known-page rewrites, not a catch-all SPA fallback. Missing
  URLs get a real 404. The unpublished Insights route temporarily redirects to
  Profile and is removed from navigation.
- Shared validation, body limits, honeypots, distributed rate limiting, timeouts,
  safe public errors, and Resend idempotency are implemented. Configure the new
  `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` before deployment;
  hosted forms deliberately fail closed without them. No service was provisioned.
- Calendar generation now produces deterministic, line-folded, UTF-8-safe tentative
  notes. Automated ICAL.js parsing verifies content and duration. The calendar
  checklist remains open because real Outlook/Apple/Google imports and real email
  delivery have not been performed.
- Owner-approved credentials, links, and case studies are still needed. The owner
  acknowledged the request but supplied no new publishable facts.
- CI and local checks cover Node validation, provider failure handling, calendar
  parsing, rate limiting, native navigation, no-JavaScript content, form retries,
  timezone conversion, themes, and automated accessibility checks on desktop and
  mobile. These checks do not replace manual assistive-technology testing.
- Preview builds emit noindex metadata and a disallowing robots file. Canonical
  URLs always point to production. Keep platform preview protection enabled.
- Before release: configure server variables, verify Vercel routes/functions and
  limits on a preview, then perform an authorized real delivery/calendar check.
  Nothing has been pushed or deployed as part of this implementation.

## Expanded test coverage

- 46 Node tests now cover validation boundaries, provider configuration and
  failures, cancellation, UTF-8 payload sizes, rate-limit expiry/outages, privacy
  of errors/logs, and calendar rollover/escaping.
- 21 browser scenarios run in four profiles: Chromium desktop, Chromium mobile,
  Firefox desktop, and WebKit mobile emulation (84 browser cases).
- The full browser run passed 83 cases and identified a macOS WebKit keyboard
  shortcut assumption. The corrected WebKit navigation case passed its targeted
  rerun; it uses Option-Tab to traverse links on macOS.
- A regression test found that invalid calendar dates such as February 30 were
  silently normalized. Server validation now rejects those inputs.
- `npm run test:coverage` reports 100% line and 99.25% branch coverage for the
  backend helpers and form client. It does not report whole-application coverage.
- The test server strips live email/Redis credentials. CI installs all three
  browser engines and retains failure reports, traces, and screenshots.

## Initial implementation validation

- Clean `npm ci` completed on Node 22.24.0; npm reported zero vulnerabilities.
- `npm run check` passed: lint, 8 Node tests, production/prerender build, and
  12 Chromium checks across desktop and mobile.
- Automated WCAG A/AA checks found no violations on the four public pages in
  either theme at the tested viewport sizes. This is not a full accessibility
  certification.
- Preview-build checks confirmed noindex metadata and production canonicals on
  all generated pages, plus a disallowing robots file.
- The unified development server was smoke-tested for page and API routing.
- Desktop/mobile screenshots and the generated social preview were inspected.
- Production JavaScript is approximately 36.9 kB gzipped.

## Review baseline and limitations (before implementation)

- Source lint and production build passed before implementation.
- Generated JavaScript was approximately 36.8 kB gzipped.
- npm audit reported 14 vulnerable dependency entries: 3 critical, 5 high,
  and 6 moderate. These include development and transitive dependencies;
  counts do not establish public-site exploitability and must be refreshed.
- Checks ran on the available Node 27 alpha, not the declared Node 22 runtime.
- Live production behavior, email delivery, mobile rendering, and performance
  scores were not verified. Deployment configuration findings require a preview
  deployment check.
- The initial review and plan did not change application code; implementation
  changes are now recorded above.

## Suggested implementation order

1. Dependencies, runtime consistency, deployment routes, and CI foundations.
2. Form validation, abuse protection, error handling, and calendar correctness.
3. Navigation, accessibility, responsive verification, and legacy cleanup.
4. Approved content, prerendering, and metadata improvements.

Keep changes in focused commits and validate each stage before proceeding.
