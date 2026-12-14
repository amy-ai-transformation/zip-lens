# Five-year ACS comparison dataset

This is a separate, reproducible comparison layer. It does not replace `data/zips.json` or `data/zcta/`.

## Periods
- 2015–2019 ACS 5-year estimates (2019 release)
- 2020–2024 ACS 5-year estimates (2024 release)

The periods do not overlap. ZCTA boundaries differ by vintage, so matching five-digit GEOIDs do not prove identical geographic footprints. The interface must keep that warning visible next to the comparison.

## Inflation
Dollar estimates and their 90% MOEs from the earlier period are converted to 2024 dollars using CPI-U U.S. city average, all items, annual averages: 2019 = 255.657; 2024 = 313.689; factor = 313.689 / 255.657 = 1.2269916333. Source: https://www.bls.gov/regions/mid-atlantic/data/ConsumerPriceIndexAnnualandSemiAnnual_Table.htm

## Statistical comparison
ACS published MOEs are at 90%. For non-overlapping periods, the comparison uses the root-sum-square of the two period MOEs. A change is marked statistically different at 90% only when the absolute change exceeds this combined MOE. Missing estimates or MOEs remain unavailable; no values are imputed.

## Measures
Poverty rate, median household income, per-capita income, median gross rent, rent burden, bachelor's degree or higher, average commute time for workers who travel to work, and households with no vehicle.

## Build
`CENSUS_API_KEY=... node scripts/build-five-year-comparison.mjs --dry` downloads and validates both periods without writing. Remove `--dry` only after inspecting the output. The output is written to `data/comparison/` and is not connected to the public interface until reviewed. After the comparison builder has been merged, the repository's **Build five-year comparison dataset** manual GitHub Actions workflow can run it using the stored Census API secret and upload a 14-day review artifact. It does not commit the data or deploy the site.
