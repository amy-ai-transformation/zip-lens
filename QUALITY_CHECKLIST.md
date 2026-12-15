# Zip Lens — Website Quality & Public Release Checklist

This is the release gate for Zip Lens. A feature is not complete merely because it builds or looks correct in one screenshot. Evaluate the application as an everyday visitor, a research user, and a person using assistive technology.

## Status key

- [x] Verified in source or automated validation. This does not automatically mean browser or assistive-technology testing is complete.
- [~] Partially implemented or only partly verified.
- [ ] Not yet verified or not yet complete.

**Current assessment:** source review, automated tests, production build, Chromium interaction checks, responsive-width checks, and automated axe scans have run successfully on the redesign branch. These automated checks do not replace manual browser, real-device, screen-reader, magnification, or usability testing. Do not treat this checklist as a launch approval.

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
- [~] Search and input validation — successful sample ZIP lookup is browser-tested; invalid, unavailable and boundary cases still need manual review.
- [~] No broken pages or images — main routes load in Chromium; a complete link, route and asset check remains.
- [~] Helpful error messages — live search status is present; all failure states need review.
- [x] Automated feature baseline — 87 automated tests passed, and browser checks cover view switching, navigation, a sample ZIP lookup, keyboard skip link and mobile-width overflow. Not all features have end-to-end coverage.

## Trust and transparency (5)

- [x] About and contact/feedback information — Help & About navigation now exposes FAQ, accessibility guidance, feedback and About.
- [~] Privacy policy — privacy information exists; review completeness and clarity for visitors.
- [x] Data sources and citations — source information is present; verify every displayed measure and its source date.
- [x] Methodology and limitations — methods and statistical reliability material exist; complete a subject-matter review.
- [x] Ownership and attribution — ownership and attribution statements are present; complete final legal/attribution review.

## Technical quality (6)

- [x] HTTPS enabled — the GitHub Pages live address uses HTTPS.
- [ ] Mobile performance checked — collect real performance measurements; do not infer speed from a successful build.
- [~] SEO metadata and page descriptions — title, description, canonical URL, indexing and social metadata were added on the redesign branch; verify the generated page and published result.
- [ ] Security and dependency review — two high-severity advisories were reported for the current dependency tree. PR #28 proposes `image-size-next@1.2.2`, a community fork based on upstream `image-size@1.2.1`; its provenance and compatibility require independent review. Newer upstream advisories published on December 14, 2026 affect `image-size` before 2.1.0, so the proposed 1.2.2 fork must also be checked against those issues before it can be considered a complete fix.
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

- Latest reviewed redesign branch: `redesign/two-experience-review`.
- Latest metadata commit reviewed before this checklist file: `484dcc976cd942f87fca011076e6a315d9451281`.
- CI at that commit: 83 tests passed, zero failed; production build completed.
- Live site: unchanged during this review.
- Next priority: assess the upstream image-size 2.1.0+ security fixes and whether the 1.x dependency can safely move to them; do not accept PR #28's 1.2.2 fork without checking the newer advisories. Then complete browser and accessibility QA.

Update this file whenever a checklist item is tested. Record the date, browser/device or assistive technology, result, and any follow-up issue. Only change an item to [x] when the stated requirement has actually been verified.
