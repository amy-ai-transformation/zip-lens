# Zip Lens

**Economic Well-Being & Anti-Poverty Action**  
*Understand your community. See what’s changing. Find a way forward.*

[View the live site](https://amy-ai-transformation.github.io/zip-lens/)

Zip Lens is a public-data tool for understanding economic well-being and anti-poverty action. It brings together information that usually lives in a dozen government websites. Type a ZIP code and see how many people live in poverty there, what households earn and pay in rent, how long people commute, what health looks like, which benefits the state offers, and how the area got to where it is. Each figure identifies its source and release or survey year. Census survey estimates include their margins of error; other measures show the uncertainty information supplied by their publisher.

## Two views, one page per job

Zip Lens is a set of separate, interactive pages over the same public data and ZIP-code lookup. Each view has a short menu, and each page does one job. Your selected ZIP follows you from page to page.

| Community (residents, families, community groups) | Research (researchers, educators, analysts, policy teams) |
| --- | --- |
| **Your community**: the ZIP snapshot | **ZIP profile**: the same lookup with its uncertainty |
| **Compare places** | **Compare and trends**: dashboards and change over time |
| **Get help and act**: assistance, officials, community guide | **Evidence**: research lenses, what works, accountability |
| **Stories and what works** | **History**: how we got here, from the poor laws of 1601 to now |
| **Help and About** | **Data, methods and export**: CSV export, public data index, sources and method |
| | **Help and About** (the same text) |

Both views use the same lookup, source data, definitions, calculations and uncertainty treatment. The Research view adds **CSV export**: the selected ZIP profile, the whole comparison set, or the current dashboard table, each with margins of error, sources, vintage and limits. Help, About, privacy and rights are written once and shown on one page in each view. Pages are plain HTML files in folders (`/`, `/compare/`, `/research/`, `/research/data/` and so on); older `#section` links still find their page. The page map lives in `src/pages.mjs`.

## Who it is for

- **Residents and families** who want to understand their own community and find help.
- **Community organizations, case workers and advocates** who need sourced local figures in one place.
- **Journalists, researchers and policymakers** looking for a fast, transparent starting point.
- **Educators**, as a reference for lessons on poverty, opportunity and public policy.

## Understand, investigate and take action

1. **Understand:** What are the economic conditions in this community?
2. **Investigate:** What factors contribute to those conditions, and how have they changed?
3. **Take action:** What programs, policies, resources and evidence-based approaches address them?

The overall concept is **Economic Well-Being & Anti-Poverty Action**. Zip Lens remains the product name. Statistical labels such as poverty rate, median household income and rent burden remain precise and unchanged.

## What it includes

- **Any-ZIP lookup.** Census income, poverty, rent, rent burden, commute, car access and earnings figures, CDC health estimates, the town and county, state benefit lines and a map point for every Census ZIP area in the country.
- **Interactive dashboards.** Compare ZIP codes side by side, put two places head to head, view state benefit lines, look at change over time, see what it costs to live, and see the nation as a whole. Any ZIP code a visitor looks up can be added to the comparisons.
- **Benefit lines for all 50 states and DC,** covering Medicaid, SNAP, child care, housing, minimum wage, cash assistance and state tax credits, read from official tables.
- **Anti-Poverty Actions & Resources.** How to get assistance, how to contact elected officials, and practical next steps.
- **Stories and research.** Seventeen sourced life stories, a "What works" table of tested programs (including studies that found no effect), and research findings on economic mobility.
- **History.** A sourced timeline of how poverty took shape in the United States, including the Great Migration, Native nations, farmworkers, rural communities, disaster recovery and the safety net.
- **Accountability.** Government audit findings, improper-payment data, a follow-the-money map, and plain-language guides to predatory lending and scams.
- **A public data index** linking to every underlying dataset, plus downloads in CSV, JSON, PDF and PowerPoint.
- **Display and language options.** Light/dark display, high contrast, larger text, and a Spanish translation that is still a draft awaiting fluent-speaker review.

## Data and method

- **Sources.** U.S. Census Bureau American Community Survey 5-year estimates, CDC PLACES health estimates, official federal and state benefit tables, and published government, academic and nonprofit sources for history, stories and research. Each figure on the page names its source.
- **Automatic refresh.** Census figures are refreshed on the first of each month by an automated job that runs the test suite first and stops for human review if any figure moves more than expected.
- **Limits.** A ZIP code area is not a neighborhood, and small areas carry wide margins of error, which the page shows next to each figure. CDC figures, history and state benefit lines are updated by hand. Puerto Rico, Guam, the U.S. Virgin Islands, the Northern Mariana Islands and American Samoa have benefit lines, but their programs differ from the states, so they show fewer lines and explain why. Topics without reliable ZIP-level data link to the nearest public source instead of showing a number. The full method and its limits are described on the site.

## The dataset

Every build publishes the full dataset at `downloads/` on the live site: all ZIP Code Tabulation Areas (CSV and Parquet) with Census margins of error, coefficients of variation and CDC PLACES confidence limits; exact national and state percentiles; a data dictionary; `metadata.json` with SHA-256 checksums; and `CITATION.cff`. The version is the Census refresh date (for example `2026.12.10`); see `CHANGELOG.md`. The compiled data is released under CC BY 4.0; cite the original Census Bureau and CDC sources too. To get a DOI, link this repository to Zenodo and publish a GitHub release. Build the files with `node scripts/build-downloads.mjs <folder>`.

## About, privacy and rights

The full statements are written once, on the site's Help and About page ([live](https://amy-ai-transformation.github.io/zip-lens/about/)). In short: Zip Lens is an independent project that organizes public data, cites its sources, asks for no personal information and has no accounts, cookies or analytics. Public availability does not make third-party material free of reuse conditions. For ownership, attribution and permissions see [IP_NOTICE.md](IP_NOTICE.md) and [RIGHTS_AND_PERMISSIONS.md](RIGHTS_AND_PERMISSIONS.md). For permission or licensing requests, contact Amy through [LinkedIn](https://www.linkedin.com/in/amy-smithfl2026/).

## Project status

Zip Lens is an actively developed public-interest data product. The Civic Data Atlas foundation and national ZCTA coverage corrections are merged. Recent product updates add a three-level discovery pathway (Community Snapshot, Explore the Evidence, Investigate the Details) and make plain-language trends and evidence available in Community View while preserving the deeper Research & Academic View. The ACS estimate-reliability disclosure presents margins of error, 90% intervals and coefficients of variation where the required values are available. Automated GitHub Actions validation and publication workflows passed for the December 17, 2026 product updates. Manual keyboard, screen-reader, magnification, cross-browser and real-device testing remains outstanding. The Spanish translation is a machine-assisted draft awaiting review by a fluent speaker. Expert reviewers and community partners are welcome.

## Built with

A static site generated with Node.js from public data files, tested automatically, and published with GitHub Actions and GitHub Pages. Maintainer refresh and deployment behavior is documented in [the GitHub Actions workflow](.github/workflows/refresh-and-publish.yml) and the [environment-variable example](.env.example).

## Creator

Conceived, designed and developed by **Amy Smith** with AI assistance (Claude, by Anthropic).

[Portfolio](https://amy-ai-transformation.github.io/amy-ai-transformation/) · [LinkedIn](https://www.linkedin.com/in/amy-smithfl2026/) · [GitHub](https://github.com/amy-ai-transformation)

© 2026 Amy Smith. All rights reserved in original human-authored project materials to the extent protected by applicable law. No general open-source license is granted. See [About, privacy and rights](#about-privacy-and-rights).
