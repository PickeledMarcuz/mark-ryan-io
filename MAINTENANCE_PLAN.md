# Website maintenance plan

Review date: 28 December 2026

This branch records proposed work from the website review. The checklist is a
plan, not a record of completed implementation. Estimates are relative: small
means a focused change; medium means changes across several components or layers.

## 1. Dependencies and delivery reliability — high priority

- [ ] **Refresh dependencies and lockfile (small).** Update compatible releases
  of Vite, Vue and its compiler, linting tools, and server dependencies. Review
  transitive advisories separately from production exposure. Avoid unrelated
  major-version migrations. Run a fresh audit after updating.
- [ ] **Standardize the supported runtime (small).** Align local development,
  CI, and hosting with the declared Node version; verify a clean installation.
- [ ] **Make page routes work on direct visits (small).** Configure Vercel SPA
  rewrites while preserving API and asset routes. Verify refreshes on every page
  and deliberate handling of unknown URLs.
- [ ] **Align local and deployed API behavior (medium).** Choose and document a
  development workflow that runs both the frontend and contact functions.
  Resolve the current static-only `npm start` behavior.

Acceptance: clean installation, lint, and build pass on the supported runtime;
page refreshes work; API requests reach handlers rather than the SPA fallback.

## 2. Contact and booking reliability — high priority

- [ ] **Share server-side validation (medium).** Validate input types, email
  format, and field lengths; reject invalid or oversized values rather than
  silently truncating them. Require a valid future booking time.
- [ ] **Protect public forms from abuse (medium).** Add request-size limits,
  deployment-appropriate rate limiting, and bot protection. Define predictable
  responses for rejected requests.
- [ ] **Improve delivery errors (small).** Add an email-provider timeout, keep
  provider diagnostics in server logs, and return safe, useful public messages.
  Handle non-JSON responses and network failures in the frontend.
- [ ] **Prevent accidental duplicate delivery (medium).** Keep client submission
  guards and introduce an appropriate server-side deduplication strategy.
- [ ] **Clarify booking semantics (small).** Use “Request an introductory call,”
  show the visitor's timezone, and explain that a preferred time requires
  confirmation. Match success messages to actual behavior.
- [ ] **Correct and verify calendar output (medium).** Review escaping, line
  folding, organizer/attendee semantics, and description newlines. Verify UTC
  conversion and imports in representative calendar clients.
- [ ] **Rewrite contact copy (small).** Explain what visitors can expect after
  submitting instead of describing backend implementation or email concealment.

Acceptance: automated handler tests cover invalid input, past dates, successful
delivery, provider rejection, and timeout without sending real email. A controlled
end-to-end check verifies delivery and calendar import before release.

## 3. Navigation and accessibility — medium priority

- [ ] **Centralize routing (medium).** Evaluate Vue Router against a small shared
  router implementation. Remove duplicated navigation interception, update
  same-page hash URLs, handle back/forward navigation and unknown routes, and
  replace fixed-delay scrolling with rendering-aware behavior.
- [ ] **Support keyboard and assistive-technology navigation (small).** Add a
  skip link, active-link semantics, route-change focus management, and live form
  status announcements.
- [ ] **Respect motion preferences (small).** Apply reduced-motion handling to
  transitions and scripted scrolling.
- [ ] **Check responsive layouts and themes (medium).** Verify keyboard focus,
  contrast, form states, header wrapping, and anchor visibility beneath the
  sticky header on mobile and desktop in both themes.
- [ ] **Harden theme initialization (small).** Validate stored preferences and
  tolerate unavailable storage; minimize incorrect-theme flashing on load.

Acceptance: keyboard-only navigation works, form results are announced, browser
history and anchors behave consistently, and mobile layouts have no horizontal
overflow or obscured targets.

## 4. Content and discoverability — medium priority

- [ ] **Replace placeholder Insights content (medium).** Publish substantive
  articles with working destinations or temporarily remove the section from
  navigation. Remove internal planning language from public copy.
- [ ] **Add evidence of experience (medium; owner input required).** Use approved
  case studies, outcomes, credentials, and professional links. Do not invent
  achievements or publish confidential client information.
- [ ] **Make services concrete (medium).** Reduce repeated positioning copy and
  describe engagement deliverables, intended audiences, and a clear next step.
- [ ] **Prerender public routes (medium).** Evaluate a lightweight approach that
  retains Vue and produces useful initial HTML and route-specific metadata.
- [ ] **Improve search and sharing metadata (small).** Add a sitemap and social
  preview image; keep canonical URLs on the production domain and define preview
  deployment indexing behavior.

Acceptance: published cards lead to real content; each public route has distinct
initial HTML and metadata; claims and case studies have owner approval.

## 5. Maintainability and regression checks — medium priority

- [ ] **Remove unused Vue 2/Vuex scaffolding (small).** Delete the unused store
  after confirming no consumers remain.
- [ ] **Retire obsolete deployment artifacts (small).** Review the setup script,
  Procfile, commented Azure workflow, and Express server against the chosen
  hosting workflow; remove unused paths and dependencies.
- [ ] **Separate lint checks from fixes (small).** Make `lint` non-mutating and
  provide a separate `lint:fix` command.
- [ ] **Add CI checks (medium).** Run clean installation, lint, build, targeted
  API tests, and navigation/form smoke tests on pull requests.
- [ ] **Update development documentation (small).** Document runtime setup,
  frontend/API startup, environment variables, verification, and deployment.

Acceptance: CI verifies the critical flows, documented setup is reproducible,
and the repository has one clear supported deployment path.

## Review baseline and limitations

- Source lint and production build passed before implementation.
- Generated JavaScript was approximately 36.8 kB gzipped.
- npm audit reported 14 vulnerable dependency entries: 3 critical, 5 high,
  and 6 moderate. These include development and transitive dependencies;
  counts do not establish public-site exploitability and must be refreshed.
- Checks ran on the available Node 27 alpha, not the declared Node 22 runtime.
- Live production behavior, email delivery, mobile rendering, and performance
  scores were not verified. Deployment configuration findings require a preview
  deployment check.
- No application changes were made as part of the review or this plan.

## Suggested implementation order

1. Dependencies, runtime consistency, deployment routes, and CI foundations.
2. Form validation, abuse protection, error handling, and calendar correctness.
3. Navigation, accessibility, responsive verification, and legacy cleanup.
4. Approved content, prerendering, and metadata improvements.

Keep changes in focused commits and validate each stage before proceeding.
