# Zip Lens

Zip Lens is a ZIP code lookup that puts poverty, income, health, benefit rules, history and action steps in one place, built only from public data. Every figure on the page shows its source, its date and its margin of error.

**Live site:** https://amy-ai-transformation.github.io/zip-lens/

## What is in this repository

| Path | What it is |
|---|---|
| `src/index.template.html` | The page, with placeholders for the data and the Census survey year |
| `data/zips.json` | The 20 sample ZIP codes and their Census survey year. The monthly refresh updates it |
| `data/zcta/` | Lookup files for any US ZIP code, built by the monthly job |
| `data/states.json` | Benefit lines for 50 states and DC, read by hand from official tables |
| `data/es.json` | The Spanish dictionary, currently an unreviewed machine draft |
| `data/map.json` | US map shapes from public Census boundary files |
| `data/site.json` | Site settings: the feedback link and an optional cookie-free page counter |
| `scripts/build-site.mjs` | Joins the template and the data into `dist/index.html` |
| `scripts/refresh-census.mjs` | Pulls current figures from the Census Bureau API |
| `scripts/refresh-all-zips.mjs` | Builds the ZIP lookup files in `data/zcta/` |
| `.github/workflows/refresh-and-publish.yml` | The monthly job: test, refresh, build and publish |
| `tests/` | Checks that run before every publish |
| `SETUP.md` | How to run the project and publish it on GitHub Pages |
| `LICENSE` | MIT license for the code. The public data keeps its publishers' terms |

## What the page includes

- A ZIP code lookup for the 20 sample areas, with Census income and poverty figures and CDC health estimates for 18 of them.
- Lookup for any US ZIP code, showing Census figures, CDC estimates where available, the town and county, state benefit lines and a map point.
- Six comparison dashboards: ZIP codes side by side, two places compared, benefit lines, change over time, the cost of living, and the nation.
- A "What works" section of tested programs, including studies that found no effect.
- History, life stories and research findings. Each history entry links to the source it was read from.
- Audit, scam and sales tax sections, a follow-the-money map, and a data index.
- Benefit lines for all 50 states and DC, and a Spanish version.

## Known limits

- **The automated refresh has not been run against the live Census API.** It has been tested only with simulated responses. The first dry run should be compared with the figures on the page.
- **Trends by ZIP code are built but not connected** to the page until the earlier-period figures are saved.
- **ZIP codes are approximations.** Census ZIP Code Tabulation Areas are not neighborhoods, and small areas have wide margins of error. Some post office box ZIP codes have no Census area.
- **Only Census figures refresh automatically.** CDC figures and the history text stay as written until they are updated by hand.
- **Some history entries are marked to confirm before citing**, and some outside links have not been re-checked since publication. Government sites change, so check links before sharing widely.
- **The Spanish version is an unreviewed machine draft.** Source titles and dataset names stay in English.
- **Puerto Rico and the U.S. territories are not modeled** in the state benefit lines.
- **The health figures are not age-adjusted,** so an older population shows more disability for that reason alone.
- **Wages, rent, child care, crime, federal spending and some other topics** link to the nearest public source and show no ZIP-level figures.

## Setup and publishing

See [SETUP.md](SETUP.md) for running the project, getting a Census key, and publishing with GitHub Pages.

## Data sources and licenses

- U.S. Census Bureau American Community Survey: public domain.
- CDC PLACES: public.
- US map shapes built from the `us-atlas` project, which derives from Census boundary files. Check its license before redistributing.
- Fonts Bricolage Grotesque and DM Sans under the SIL Open Font License, installed from the Fontsource packages and published with the site, so visitors do not contact Google.
- The code is licensed under MIT; see `LICENSE`.
