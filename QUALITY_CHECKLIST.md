# Zip Lens — Website Quality & Public Release Checklist

This is the release gate for Zip Lens. A feature is not complete merely because it builds or looks correct in one screenshot. Evaluate the application as an everyday visitor, a research user, and a person using assistive technology.

## Status key

- [x] Verified in source or automated validation. This does not automatically mean browser or assistive-technology testing is complete.
- [~] Partially implemented or only partly verified.
- [ ] Not yet verified or not yet complete.

**Current assessment (December 17, 2026):** GitHub Actions validation passed for the merged progressive-discovery and Community View evidence updates, including unit tests, production build, dependency security gate, Chromium interaction checks, and automated accessibility checks. The publication workflow also passed. These automated checks do not replace manual browser, real-device, screen-reader, magnification, or usability testing. Do not treat this checklist as a launch approval.

## Design and presentation (5)

- [~] Professional visual identity — a defined visual system exists; final browser review is outstanding.
- [x] Consistent colors, typography and spacing — design tokens and experience styles are present.
- [~] Clear homepage and navigation — two audience experiences and navigation destinations are implemented; usability review is outstanding.
- [~] No unnecessary clutter — progressive organization is implemented; visitor testing is outstanding.
- [~] Consistent desktop and mobile layouts — responsive CSS exists; actual device testing is outstanding.

## Accessibility (5)

- [x] High-contrast display option exists in the application.
- [x] Readable and adjustable text options exist in the application.
- [~] Keyboard accessibility — visible focus styling and some keyboard-friendly controls exist; full keyboard-only testing is outstanding.
- [ ] Screen-reader compatibility — not yet verified with NVDA, JAWS, VoiceOver or TalkBack.
- [~] Accessible charts, tables and forms — axe scans report no serious or critical violations across both views and display themes; chart/table alternatives and all data interactions still need manual review.

## Functionality (5)

- [~] Every button and link works — Chromium smoke tests cover the two-view selector, key navigation, Help & About and ZIP search; full link/button inventory remains.
- [~] Search and input validation — PR #32 is merged. It removes hard-coded exclusions for ZCTAs present in the national shard and clarifies unmatched postal ZIPs without substituting a nearby geography. Automated regression coverage is in place. Invalid syntax, unmatched postal ZIPs, missing shards, network failures and national boundary cases still need manual review.
- [~] Sample comparison integrity — one Tallahassee example remains; the 18 curated ZIP areas are explicitly described as examples, not a statistically representative national sample. Review the selection and source completeness before treating the comparisons as research findings.
- [~] No broken pages or images — main routes load in Chromium; a complete link, route and asset check remains.
- [~] Helpful error messages — live search status is present; all failure states need review.
- [x] Automated feature baseline — the latest merged product update passed the repository validation workflow, including unit tests, production build, dependency security gate, Chromium interactions and automated accessibility checks. Not all features have end-to-end coverage.

## Trust and transparency (5)

- [x] About and contact/feedback information — Help & About navigation now exposes FAQ, accessibility guidance, feedback and About.
- [~] Privacy policy — privacy information exists; review completeness and clarity for visitors.
- [x] Data sources and citations — source information is present; verify every displayed measure and its source date.
- [x] Methodology and limitations — methods and statistical reliability material exist; complete a subject-matter review.
- [x] Ownership and attribution — ownership and attribution statements are present; complete final legal/attribution review.

## Technical quality (6)

- [x] HTTPS enabled — the GitHub Pages live address uses HTTPS.
- [ ] Mobile performance checked — collect real performance measurements; do not infer speed from a successful build.
- [~] SEO metadata and page descriptions — title, description, canonical URL, indexing and social metadata are present in the site source; verify the generated page and published result.
- [x] Dependency security audit — the redesign pins the transitive `image-size` dependency to upstream `2.1.0`, avoiding PR #28's community fork. Latest `npm audit` reports 0 info, 0 low, 0 moderate, 0 high and 0 critical advisories; CI fails on high-severity findings. A separate repository/history secret review remains outstanding.
- [x] Automated tests and GitHub Actions — latest validation passed 87 tests, completed the production build, verified the dependency override, and passed Chromium interaction and axe scans.
- [ ] No exposed credentials or sensitive information — complete repository, history, workflow and generated-output secret review.

## Public launch (5)

- [ ] Tested in multiple browsers — Chrome, Edge, Firefox and Safari where available.
- [~] Responsive-width check — Chromium at 390px showed no horizontal page overflow; physical Android/iPhone devices, tablet layouts and zoom behavior remain to be tested.
- [ ] No console errors — inspect both views and key workflows in browser developer tools.
- [~] Accessibility audit — axe scans reported no violations in Community View (light, dark and high-contrast themes at 22px text) or Research & Academic View. Manual keyboard, screen-reader, magnification and human usability review remain.
- [ ] Final production deployment verified — verify the approved commit, HTTPS, routes, data date and live behavior after an explicitly approved deployment.

## Non-negotiable release gates

1. Resolve or formally document every high/critical dependency advisory before release; do not silence audit findings just to obtain a green check.
2. Preserve the same source data, definitions, calculations and uncertainty treatment across Community View and Research & Academic View.
3. Clearly distinguish postal ZIP codes from Census ZIP Code Tabulation Areas (ZCTAs).
4. Never invent, silently substitute, or present unavailable data as a measured zero.
5. Show the source, survey/data year, retrieval/update date, margin of error where applicable, and limitations alongside relevant statistics.
6. Verify that exports, charts and tables remain understandable and usable with assistive technology.
7. Do not merge to `main`, publish, or deploy without explicit owner approval.

## Review record

- Product foundation: Civic Data Atlas redesign and national ZCTA coverage correction are merged to `main` (PRs #31 and #32).
- December 17, 2026 updates: [PR #37](https://github.com/amy-ai-transformation/zip-lens/pull/37) merged the three-level discovery pathway; [PR #38](https://github.com/amy-ai-transformation/zip-lens/pull/38) made plain-language trends and evidence available in Community View.
- Validation: GitHub Actions validation and refresh/publication workflows passed for PR #37 and PR #38. The validation workflow includes unit tests, production build, dependency security checks, Chromium browser interactions and automated accessibility checks.
- ACS reliability: the community profile includes an expandable estimate-reliability explanation with MOE, 90% interval and CV where data permit. Missing estimates or MOEs remain unavailable; top-coded measures are not presented as precise values.
- Outstanding manual checks: keyboard-only review, screen-reader testing with NVDA/JAWS/VoiceOver/TalkBack, magnification, cross-browser and real-device testing, performance measurement, and complete secret/history review.
- No internal product blueprint or private planning documents are published in this public repository.

Update this file whenever a checklist item is tested. Record the date, browser/device or assistive technology, result, and any follow-up issue. Only change an item to [x] when the stated requirement has actually been verified.
