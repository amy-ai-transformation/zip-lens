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

## Measure definitions and source formulas

The source tables and denominators are fixed explicitly. A rate uses the table's own universe, not a generic population denominator.

| Comparison measure | ACS detailed table fields | Universe and calculation |
|---|---|---|
| Poverty rate | B17001_002 / B17001_001 | Population for whom poverty status is determined; below-poverty count divided by the corresponding total. |
| Median household income | B19013_001 | Published median for households; use the Census estimate and its own MOE. |
| Per-capita income | B19301_001 | Published per-capita estimate for the total population; use its own MOE. |
| Median gross rent | B25064_001 | Published median for renter-occupied housing units paying cash rent; use its own MOE. |
| Rent burden 30%+ | B25070_007–_010 divided by B25070_002–_010 | Renter-occupied housing units. The denominator includes categories with a computed rent-to-income ratio and excludes _011 (“Not computed”). |
| Bachelor's degree or higher | B15003_022–_025 divided by B15003_001 | Population 25 years and over; sums bachelor's, master's, professional-school and doctorate degrees. |
| Average commute time | B08013_001 divided by B08303_001 | Workers 16 years and over who did not work from home; aggregate travel minutes divided by workers. This is a ratio, not a subset proportion. |
| Households without a vehicle | B08201_002 divided by B08201_001 | Households; no-vehicle households divided by all households. |

For derived percentages, the numerator MOEs for mutually exclusive component categories are combined by root-sum-square, then the Census subset-proportion formula is applied. If its subtraction radicand is negative, the Census handbook directs users to use the ratio formula with a plus sign. Average commute uses that plus-sign ratio formula because aggregate minutes are not a count-subset of workers. These are approximations; the Census handbook cautions that the component MOE approach does not account for covariance. Source: [ACS General Handbook, Chapter 8](https://www.census.gov/content/dam/Census/library/publications/2018/acs/acs_general_handbook_2018_ch08.pdf).

Table definitions: [B17001](https://data.census.gov/table/ACSDT5Y2024.B17001), [B19013](https://data.census.gov/table/ACSDT5Y2024.B19013), [B19301](https://data.census.gov/table/ACSDT5Y2024.B19301), [B25064](https://data.census.gov/table/ACSDT5Y2024.B25064), [B25070](https://data.census.gov/table/ACSDT5Y2024.B25070), [B15003](https://data.census.gov/table/ACSDT5Y2024.B15003), [B08013](https://data.census.gov/table/ACSDT5Y2024.B08013), [B08303](https://data.census.gov/table/ACSDT5Y2024.B08303), and [B08201](https://data.census.gov/table/ACSDT5Y2024.B08201).

PUMS person/household weights and Successive Difference Replication (SDR) are not used in this detailed-table ZCTA comparison. They belong in a separate PUMS microdata workflow, not in these published table estimates.

## Independent source verification

Run `node scripts/validate-five-year-source.mjs` to verify representative ZCTAs from both Census releases. Run `node scripts/validate-five-year-source.mjs --all` to independently recalculate all eight measures and MOEs and verify the two-period comparison results for every ZCTA returned by both releases. It checks source-table concepts and selected variable labels before calculations. The script is read-only and does not write or publish comparison data.

The pull-request validation workflow runs the full `--all` audit against live Census API responses, using the `CENSUS_API_KEY` secret for request limits. The manual GitHub Actions workflow can also run a sample or full national source audit on demand.

## Build
`CENSUS_API_KEY=... node scripts/build-five-year-comparison.mjs --dry` downloads and validates both periods without writing. Remove `--dry` only after inspecting the output. The output is written to `data/comparison/` and is not connected to the public interface until reviewed. After the comparison builder has been merged, the repository's **Build five-year comparison dataset** manual GitHub Actions workflow can run it using the stored Census API secret and upload a 14-day review artifact. It does not commit the data or deploy the site.
