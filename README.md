# Zip Lens

**Economic Well-Being & Anti-Poverty Action**  
*Understand your community. See what’s changing. Find a way forward.*

[View the live site](https://amy-ai-transformation.github.io/zip-lens/)

Zip Lens is a public-data tool for understanding economic well-being and anti-poverty action. It brings together information that usually lives in a dozen government websites. Type a ZIP code and see how many people live in poverty there, what households earn and pay in rent, how long people commute, what health looks like, which benefits the state offers, and how the area got to where it is. Each figure identifies its source and release or survey year. Census survey estimates include their margins of error; other measures show the uncertainty information supplied by their publisher.

## Two ways to use Zip Lens

Zip Lens offers two viewing experiences over the same public data and ZIP-code lookup:

- **Community View** is the welcoming starting point for residents, families, students and community groups: a plain-language community snapshot, comparisons, support resources and practical next steps.
- **Research & Academic View** is for researchers, educators, analysts and policy teams: detailed measures, dashboards, trends, source definitions, uncertainty, methodology, accountability, policy tools and exports.

Both experiences use the same ZIP lookup, source data, definitions, calculations and uncertainty treatment. Switching views changes the organization and depth of presentation, not the underlying statistics. Help, FAQ, accessibility guidance, feedback and About information remain available in either view. The original source template and datasets remain the content authority.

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

## Public sources and original work

Zip Lens is an independently developed application that organizes and presents publicly available government statistics, public program tables, historical records, and published research. It cites its sources so readers can identify where information came from and review the underlying material.

Public availability does not mean every accompanying item is free of reuse conditions. Third-party reports, articles, photographs, maps, fonts, software, and datasets may carry their own copyright, license, attribution, or terms-of-use requirements. Zip Lens does not claim ownership of those underlying sources or third-party materials. The original Zip Lens code, interface, data-processing logic, organization, documentation, and original explanatory writing are distinct from the source material and are subject to the ownership notice below.

## Privacy

Zip Lens asks for no personal information and has no accounts, cookies or analytics. The ZIP codes a visitor looks up stay in that browser and are never sent to the creator. The published site serves its own data files and loads the Source Serif 4 and Inter typefaces from Google Fonts. A browser may contact Google to retrieve those font files; the site does not send ZIP lookups to Google Fonts. Optional feedback can be sent as a public GitHub issue, and the page says so before anyone uses it. The full privacy statement and disclaimer are on the site.

Zip Lens is an independent project. It is not affiliated with or endorsed by any government agency, nonprofit organization or university, and it does not give medical, legal, financial or benefits advice.

## Project status

Zip Lens is an actively developed public-interest data product. The Civic Data Atlas foundation and national ZCTA coverage corrections are merged. Recent product updates add a three-level discovery pathway (Community Snapshot, Explore the Evidence, Investigate the Details) and make plain-language trends and evidence available in Community View while preserving the deeper Research & Academic View. The ACS estimate-reliability disclosure presents margins of error, 90% intervals and coefficients of variation where the required values are available. Automated GitHub Actions validation and publication workflows passed for the December 17, 2026 product updates. Manual keyboard, screen-reader, magnification, cross-browser and real-device testing remains outstanding. The Spanish translation is a machine-assisted draft awaiting review by a fluent speaker. Expert reviewers and community partners are welcome.

## Built with

A static site generated with Node.js from public data files, tested automatically, and published with GitHub Actions and GitHub Pages. Maintainer refresh and deployment behavior is documented in [the GitHub Actions workflow](.github/workflows/refresh-and-publish.yml) and the [environment-variable example](.env.example).

## Creator and ownership

Conceived, designed and developed by **Amy Smith** with AI assistance (Claude, by Anthropic).

[Portfolio](https://amy-ai-transformation.github.io/amy-ai-transformation/) · [LinkedIn](https://www.linkedin.com/in/amy-smithfl2026/) · [GitHub](https://github.com/amy-ai-transformation)

**Creator attribution:** Zip Lens was conceived and directed by Amy Smith. The product concept, project direction, research framing, editorial organization, original design decisions and human-authored contributions are attributed to Amy Smith. AI tools assisted with portions of development.

© 2026 Amy Smith. All rights reserved in original human-authored project materials to the extent protected by applicable law. No general open-source license is granted. No permission is granted to reproduce, adapt, distribute, republish or commercially reuse the original project materials except as permitted by applicable law or GitHub's Terms of Service. Because this is a public GitHub repository, GitHub users may view and fork it under GitHub's platform terms; this notice does not override those terms or erase copies already made.

Copyright protects qualifying original expression, not an abstract idea, concept, method or system. AI-generated portions may have different copyright status; the notice does not claim exclusive copyright over material that applicable law does not protect. Third-party software, fonts, map assets, datasets and public-agency data remain subject to their own licenses and terms.

For permission, research, partnership or licensing inquiries, contact Amy through [LinkedIn](https://www.linkedin.com/in/amy-smithfl2026/). See [RIGHTS_AND_PERMISSIONS.md](RIGHTS_AND_PERMISSIONS.md) for the project rights and attribution statement.
