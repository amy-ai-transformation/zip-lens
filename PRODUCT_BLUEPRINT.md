# Zip Lens Product Blueprint

## Product direction

Zip Lens is a public-interest community data product, not a collection of dashboards. Its purpose is to help people understand local economic well-being, compare places responsibly, find practical resources, and inspect the evidence behind the findings.

**Product promise:** Understand your community. See what's changing. Find a way forward.

The Civic Data Atlas identity should remain editorial, calm, accessible, and evidence-led. The application should feel like one coherent product across mobile and desktop.

## Product experience

### 1. Start: Find a community
- Make ZIP lookup the primary action.
- Explain in plain language that a postal ZIP and a Census ZIP Code Tabulation Area (ZCTA) are not identical.
- Keep examples optional and visually secondary.
- Never use the sample list as a whitelist for lookup.
- Preserve ZIP codes as five-character strings, including leading zeroes.
- Distinguish invalid input, unavailable Census geography, missing source measures, and network errors.
- Never silently substitute a nearby geography or turn missing data into zero.

### 2. Community View
Designed for residents, families, students, local organizations, and people encountering the data for the first time.

- A concise community snapshot with a small number of meaningful measures.
- Plain-language explanations and visible source years.
- Clear uncertainty and margin-of-error explanations.
- Geographic context and a map that supports understanding rather than decoration.
- Comparisons only when the time periods and geographies are statistically appropriate.
- Practical next steps and local/national resource links.
- Progressive disclosure for details that are useful but not needed by everyone.

### 3. Research & Academic View
Designed for researchers, educators, analysts, journalists, and policy teams.

- Full measure catalogue and definitions.
- Estimates, margins of error, confidence intervals, reliability notes, and source lineage.
- Geographic and time-period comparison tools with limitations made explicit.
- Methods, data dictionaries, release vintages, update dates, and known gaps.
- Downloadable data with citations and machine-readable metadata.
- No unsupported causal claims or false precision.

### 4. Shared product services
Both views must use the same trusted underlying services:
- ZIP/ZCTA resolution and geography metadata.
- Census ACS data and calculation layer.
- CDC PLACES data and availability metadata.
- Comparison and charting layer.
- Source, vintage, and refresh metadata.
- Accessibility, language, theme, and display preferences.
- Export and citation services.

A view may change the explanation and amount of detail; it must not change the underlying source values or calculations.

## Information architecture

Keep five primary destinations:
1. Community Overview
2. Compare & Measure Change
3. Economic & Anti-Poverty Actions
4. Research & Evidence
5. Data & Methodology

Use progressive disclosure inside each destination. Put the most common task first, supporting context second, and specialist detail behind clear expandable sections. Avoid duplicating the same explanation in multiple places; link to one authoritative explanation.

## Data and geography rules

- Treat postal ZIP codes and Census ZCTAs as related but different geographies.
- The national ZCTA files are the lookup data source; the sample dataset is for selected examples and comparison context only.
- A five-digit ZIP that has no matching ZCTA should receive a clear explanation, not an invalid-ZIP message.
- Preserve leading zeroes.
- Keep the national lookup independent of sample selection and history/story pins.
- Report coverage by geography and source vintage. Do not claim every postal ZIP has a Census ZCTA.
- Show missing CDC measures as unavailable, not as zero or as a statement about the community.
- Do not compare overlapping ACS five-year periods as if they were independent periods.
- Keep calculations, universes, confidence levels, and source definitions explicit.

## Quality and trust requirements

Every public-facing measure should have:
- Source and dataset/release year.
- Geography and population universe.
- Estimate and uncertainty where supplied.
- Refresh date or a clear statement that it is not refreshed live.
- A note for unavailable, suppressed, or unreliable values.

Every release should check:
- National ZIP/ZCTA lookup and leading-zero ZIPs.
- Invalid, unmatched, missing-data, and network-failure states.
- Sample ZIPs do not control national lookup.
- Charts, tables, maps, comparisons, and exports agree.
- Keyboard use, screen-reader labels, focus visibility, contrast, and text scaling.
- Mobile layouts and major desktop browsers.
- Dependency/security checks, secret scanning, and build/deployment health.
- No private conversations, credentials, or personal account data in the repository.

## Delivery plan

### Phase 1 — Stabilize the foundation
- Remove unintended ZIP exclusions and add regression tests.
- Audit every national data shard, source refresh, ZIP resolver, and geography label.
- Reconcile sample ZIPs, map pins, and historical-story references.
- Correct stale documentation and quality-checklist claims.
- Verify data refresh and build workflows without exposing API keys.

### Phase 2 — Simplify the experience
- Review every existing section and assign it to a clear user task.
- Remove repetition, consolidate overlapping content, and prioritize essential actions.
- Improve first-run ZIP lookup, loading, error, and no-match states.
- Make Community View the calm, understandable starting point.
- Keep Research View deep, rigorous, and navigable.

### Phase 3 — Complete the product system
- Standardize navigation, page headings, spacing, typography, buttons, forms, charts, tables, maps, and disclosures.
- Improve map context, chart explanations, comparison controls, and export/citation workflows.
- Verify language and accessibility settings work consistently throughout the application.
- Ensure responsive behavior across common phone, tablet, and desktop sizes.

### Phase 4 — Validate and release
- Run automated tests, production build, browser QA, and accessibility scans.
- Conduct manual keyboard, screen-reader, mobile, and data spot checks.
- Verify national coverage and selected Census API records independently.
- Publish a release note and update the public documentation.
- Merge and deploy only after review and approval.

## Scope control

This blueprint is the product direction and acceptance framework. It does not certify that every item is implemented or tested. Changes to statistical definitions, source data, refresh logic, or published estimates require separate evidence and review. Visual cleanup must not silently alter research or calculations.
