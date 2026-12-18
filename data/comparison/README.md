# Five-year ACS comparison dataset

This is a separate, reproducible comparison layer. It does not replace `data/zips.json` or `data/zcta/`.

## Periods
- 2015–2019 ACS 5-year estimates (2019 release)
- 2020–2024 ACS 5-year estimates (2024 release)

The periods do not overlap. ZCTA boundaries differ by vintage, so matching five-digit GEOIDs do not prove identical geographic footprints. The Census Bureau also advises caution comparing 2020–2024 with earlier ACS 5-year periods because of 2020 population-control and weighting-method changes, and because five-year estimates smooth short-term changes. The interface must keep both warnings visible next to the comparison. Source: https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data/2024.html

## Inflation
Dollar estimates and their 90% MOEs from the earlier period are converted to 2024 dollars using BLS Consumer Price Index Research Series using current methods (R-CPI-U-RS), as specified by Census for comparing these ACS periods: 2019 = 375.8; 2024 = 462.5; factor = 462.5 / 375.8 = 1.23070782. The Census Bureau states that the 2015–2019 ACS 5-year dollar estimates are in 2019 dollars and recommends this factor to convert them to 2024 dollars. Sources: https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data/2024.html and https://www.bls.gov/cpi/research-series/r-cpi-u-rs-home.htm

## Statistical comparison
ACS published MOEs are at 90%. For non-overlapping periods, the comparison uses the root-sum-square of the two period MOEs. A change is marked statistically different at 90% only when the absolute change exceeds this combined MOE. MOEs for derived percentages are approximations: component MOEs are combined using the Census handbook approach, which does not account for covariance and may overstate or understate uncertainty. This limitation is displayed next to the comparison. Missing estimates or MOEs remain unavailable; no values are imputed. Source: https://www.census.gov/content/dam/Census/library/publications/2018/acs/acs_general_handbook_2018_ch08.pdf

## Measures
Poverty rate, median household income, per-capita income, median gross rent, rent burden, bachelor's degree or higher, average commute time for workers who travel to work, and households with no vehicle.

## Build
`CENSUS_API_KEY=... node scripts/build-five-year-comparison.mjs --dry` downloads and validates both periods without writing. Remove `--dry` only after inspecting the output. The output is written to `data/comparison/`. The scheduled or manual **Refresh and publish** workflow builds it with the stored `CENSUS_API_KEY` secret and commits it with the other refreshed data, and the site build copies it to `comparison/`, which is what the Five-year comparison panel reads. The separate **Build five-year comparison dataset** workflow still produces a 14-day review file without committing anything. The key is only ever read from the environment on GitHub; it is never in a file or sent to a browser.
