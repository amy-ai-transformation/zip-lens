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
- Make accessible employment, training, housing, and disability support resources discoverable without requiring users to disclose a disability.

### 3. Research & Academic View
Designed for researchers, educators, analysts, journalists, and policy teams.

- Full measure catalogue and definitions.
- Estimates, margins of error, confidence intervals, reliability notes, and source lineage.
- Geographic and time-period comparison tools with limitations made explicit.
- Methods, data dictionaries, release vintages, update dates, and known gaps.
- Downloadable data with citations and machine-readable metadata.
- No unsupported causal claims or false precision.
- Research disability employment, accessible technology, inclusive hiring, accommodations, skills development, and program outcomes as connected but distinct topics.

### 4. Shared product services
Both views must use the same trusted underlying services:
- ZIP/ZCTA resolution and geography metadata.
- Census ACS data and calculation layer.
- CDC PLACES data and availability metadata.
- Comparison and charting layer.
- Source, vintage, and refresh metadata.
- Accessibility, language, theme, and display preferences.
- Export and citation services.
- A resource catalogue with provider, audience, eligibility, delivery mode, accessibility information, source, and last-verified date.

A view may change the explanation and amount of detail; it must not change the underlying source values or calculations.

## Information architecture

Keep five primary destinations:
1. Community Overview
2. Compare & Measure Change
3. Economic & Anti-Poverty Actions
4. Research & Evidence
5. Data & Methodology

Use progressive disclosure inside each destination. Put the most common task first, supporting context second, and specialist detail behind clear expandable sections. Avoid duplicating the same explanation in multiple places; link to one authoritative explanation.

### Dedicated research and action area: Disability, Accessibility & Inclusive Careers

This is a first-class topic within Research & Evidence, with direct service links surfaced in Economic & Anti-Poverty Actions. It must not be reduced to a generic accessibility statement or treated as one narrow population or employment pathway.

Organize it into these connected tracks:

1. **Skills and digital confidence**
   - Accessible digital literacy, AI literacy, job-related technology, foundational and advanced skills.
   - Self-paced, instructor-led, supported, remote, and in-person learning options.
   - Microsoft Accessibility learning resources, including AI Skills for Accessibility; AI for people with intellectual and developmental disabilities; AI for job coaches in supported employment; AI and accessibility; accessible AI experiences; and screen-reader guidance for Copilot.
   - Clearly label course audience, duration, prerequisites, format, cost if verified, and whether a credential is offered. A course is not automatically a recognized job credential.

2. **Career pathways and training**
   - State Vocational Rehabilitation (VR), American Job Centers, WIOA-supported services, community colleges, registered apprenticeships, and employer-based training.
   - Social Security Ticket to Work for eligible SSDI/SSI beneficiaries ages 18–64, including Employment Networks, Workforce Employment Networks, VR agencies, job coaching, placement, and benefits counseling.
   - Transferable skills, career exploration, credentials, and pathways into growing occupations.
   - Do not imply all programs have the same eligibility rules, funding, or service coverage.

3. **Inclusive hiring and employer practice**
   - Accessible recruitment, interview accommodations, onboarding, job coaching, retention, advancement, and inclusive management.
   - Microsoft resources: Neurodiversity Hiring Program; Interview Accommodations Guide; Supported Employment Toolkit; Autism at Work Playbook; and Employee Engagement and Growth playbooks.
   - Distinguish an employer's own hiring program from a general resource that other employers can adapt. Do not imply Microsoft program participation guarantees a job or is open in every location.

4. **Workplace accommodations and assistive technology**
   - Job Accommodation Network (JAN) guidance, assistive technology, reasonable accommodations, accessible workplace technology, and employer support.
   - U.S. Department of Labor Office of Disability Employment Policy (ODEP), Employer Assistance and Resource Network on Disability (EARN), and accessible technology resources.
   - Present accommodations as individualized and interactive; avoid suggesting a one-size-fits-all solution or giving legal advice.

5. **Benefits, rights, and support**
   - Ticket to Work and Work Incentives information, benefits counseling, Protection and Advocacy for Beneficiaries of Social Security (PABSS), and local/state VR services.
   - Explain that work can affect cash and health benefits in different ways; link to qualified benefits counseling before a user makes decisions.
   - Clearly distinguish official government services, nonprofit providers, employer resources, and commercial services.

6. **Disability data and evidence**
   - Disability employment, labor-force participation, unemployment, earnings, poverty, education, internet access, and access to transportation, where authoritative data and valid geographic detail exist.
   - Disaggregate carefully when source data supports it, and explain small-sample uncertainty, suppression, and gaps.
   - Do not infer disability status for individuals or create person-level disability profiles from ZIP-level data.
   - Never imply that a ZIP-level correlation describes every disabled resident or establishes causation.

Design the experience around user choice and accessibility: no disability disclosure required to browse; plain-language summaries; keyboard and screen-reader support; captions and transcripts; accessible document formats; adjustable text; clear contrast; and multiple ways to contact or use a service. Where a resource's accessibility has not been verified, say so rather than assuming it.

### Resource catalogue standard

Every listed resource should record:
- Official provider and direct destination URL.
- Who the resource is designed to serve and eligibility restrictions.
- Service type: learning, credential, job search, VR, benefits counseling, accommodation, assistive technology, hiring, or peer/support service.
- Delivery mode and geographic coverage (local, state, national, virtual, or in-person), if verified.
- Cost and funding details only when confirmed.
- Accessibility and accommodation information, including known limitations.
- Whether the offering is currently available, a standing resource, a time-limited cohort, or an employer-specific program.
- Last checked date, source publication/update date when available, and a clear correction/reporting route.

Do not scrape or publish personal information about service users. Do not rank providers without transparent criteria and reliable outcome data.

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
- Respect each dataset's native geography. Disability and employment measures may be available at different geographies and periods; do not force them into a ZIP-level profile when the source does not support it.
- Keep person-level benefit, disability, accommodation, and service-use data out of the public product.

## Quality and trust requirements

Every public-facing measure should have:
- Source and dataset/release year.
- Geography and population universe.
- Estimate and uncertainty where supplied.
- Refresh date or a clear statement that it is not refreshed live.
- A note for unavailable, suppressed, or unreliable values.

Every public-facing resource should have:
- Official provider, audience, eligibility, service type, delivery mode, and last-verified date.
- Clear labeling of government, nonprofit, employer, educational, and commercial resources.
- A visible note when accessibility, cost, current availability, or outcomes have not been verified.

Every release should check:
- National ZIP/ZCTA lookup and leading-zero ZIPs.
- Invalid, unmatched, missing-data, and network-failure states.
- Sample ZIPs do not control national lookup.
- Charts, tables, maps, comparisons, and exports agree.
- Keyboard use, screen-reader labels, focus visibility, contrast, captions/transcripts, accessible documents, and text scaling.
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
- Build the Disability, Accessibility & Inclusive Careers research collection and resource catalogue before attempting automated local-provider matching.
- Prototype a resource finder that supports accessible filters and multiple service modes without requiring sensitive disclosure.

### Phase 4 — Validate and release
- Run automated tests, production build, browser QA, and accessibility scans.
- Conduct manual keyboard, screen-reader, mobile, and data spot checks.
- Verify national coverage and selected Census API records independently.
- Validate resource links, eligibility descriptions, delivery modes, accessibility claims, and last-checked dates.
- Publish a release note and update the public documentation.
- Merge and deploy only after review and approval.

## Scope control

This blueprint is the product direction and acceptance framework. It does not certify that every item is implemented or tested. Changes to statistical definitions, source data, refresh logic, or published estimates require separate evidence and review. Visual cleanup must not silently alter research or calculations.
