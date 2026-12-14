# ACS 5-Year ZCTA Methodology and Validation Checklist

Status: proposed review checklist for the separate 2015–2019 vs. 2020–2024 comparison layer.

This document describes statistical rules that should be documented and tested before the comparison dataset is connected to the public interface. It does not authorize publication of comparison data.

## 1. Core rules
- [ ] Treat ACS five-year values as survey estimates, not exact counts or complete enumerations.
- [ ] Use the ACS-published estimate and its matching 90% margin of error (MOE) when a table publishes the measure directly.
- [ ] Do not divide a published percentage by population or recalculate it from a different denominator without a documented reason.
- [ ] For a genuinely derived rate, define the numerator, denominator, universe, geography, period, and units explicitly: **rate = 100 × numerator / denominator**.
- [ ] Ensure numerator and denominator refer to compatible universes and the same ACS release and geography.
- [ ] Do not substitute total population for a measure-specific denominator (for example, renter households or workers who commute).
- [ ] Preserve full precision through calculations; round only for display.
- [ ] Keep unavailable estimates and MOEs unavailable. Never impute or silently substitute zero.

## 2. ACS uncertainty formulas
ACS table MOEs are published at the 90% confidence level.
- Standard error: **SE = MOE / 1.645**
- 90% confidence interval: **estimate ± MOE** (equivalent to estimate ± 1.645 × SE).
- Coefficient of variation: **CV = SE / abs(estimate) = MOE / (1.645 × abs(estimate))**.

Important:
- CV is a relative-uncertainty diagnostic, not an automatic pass/fail decision. If the interface uses categories or thresholds, cite and document the chosen rule.
- If the estimate is zero or unavailable, CV is unavailable; do not divide by zero.
- For bounded quantities such as percentages, do not display an impossible interval outside 0%–100% without clearly explaining the unbounded statistical interval and display treatment. Do not silently alter the underlying MOE.

## 3. Comparing non-overlapping five-year periods
For independent estimates from non-overlapping periods:
- Difference: **D = E_later − E_earlier**
- Combined 90% MOE: **MOE_D = sqrt(MOE_earlier² + MOE_later²)**
- Equivalent standardized statistic: **Z = D / sqrt(SE_earlier² + SE_later²)**
- 90% test: statistically different when **abs(D) > MOE_D** (equivalently abs(Z) > 1.645).

Implementation safeguards:
- [ ] Do not calculate a significance result unless both estimates and both MOEs are available.
- [ ] Label results as “statistically different at 90%” rather than implying causation or practical importance.
- [ ] Distinguish “not statistically different” from “the values are equal.”
- [ ] Apply the same inflation adjustment to the earlier dollar estimate and its MOE before comparing dollar measures.
- [ ] Do not inflation-adjust percentages, counts, commute times, or other non-dollar measures.
- [ ] Keep cautions visible: different ZCTA boundary vintages, 2020–2024 population-control/weighting changes, and five-year smoothing.

## 4. Measure-by-measure validation
The current builder uses these ACS detailed-table sources. Tests should assert the source variables, universe, numerator/denominator, units, and uncertainty treatment for each measure.

| Measure | Current source | Validation requirement |
|---|---|---|
| Poverty rate | B17001 | Confirm the published poverty percentage or verify the derived numerator and denominator against the table universe. Do not use total ZCTA population as a substitute without justification. |
| Median household income | B19013 | Use the published median and its MOE. Do not treat the median as a count or derive it by dividing totals. |
| Per-capita income | B19301 | Use the published per-capita estimate and MOE. |
| Median gross rent | B25064 | Use the published median gross rent and MOE; confirm the renter-occupied universe in table documentation. |
| Rent burden 30%+ | B25070 | Verify the exact mutually exclusive categories included in the numerator and the applicable renter-household denominator. Test the missing-category fallback separately and document its limitations. |
| Bachelor’s degree or higher | B15003 | Verify that the numerator sums bachelor’s, master’s, professional-school, and doctorate categories, and that the denominator is the applicable population age 25+ universe. |
| Average commute time | B08013 and B08303 | Verify total travel time numerator and matching worker denominator. Validate the ratio estimate and ratio MOE formula against Census guidance; do not treat this as a simple population rate. |
| Households without a vehicle | B08201 | Verify the no-vehicle household count and total-household denominator. Confirm both variables describe the same household universe. |

## 5. Derived-rate and derived-MOE requirements
For a derived percentage **P = 100 × X / Y**:
- [ ] Document the exact Census table cells used for X and Y.
- [ ] Use the Census handbook’s recommended approximation for the MOE of a derived ratio or percentage, as appropriate to the table and relationship.
- [ ] Do not assume numerator and denominator are independent when the Census method requires a covariance term or a prescribed approximation.
- [ ] If the chosen approximation omits covariance, disclose that limitation and describe the resulting uncertainty as approximate.
- [ ] Add test cases for zero denominators, missing component estimates, missing component MOEs, negative/invalid inputs, and estimates near the bounds.

The shortcut **sqrt(MOE_X² + MOE_Y²)** is not a general-purpose formula for a ratio or percentage MOE. The formula must match the statistical relationship and Census guidance.

## 6. PUMS is a separate methodology
The 80-replicate Successive Difference Replication (SDR) procedure applies to ACS PUMS microdata estimates, not to published ACS detailed-table ZCTA estimates.
- [ ] Do not apply PUMS person/household weights or replicate-weight variance formulas to the current detailed-table comparison.
- [ ] If PUMS is ever added, build a separate module with its own geography limitations, weighting, variance estimation, and documentation. PUMS geography generally does not provide individual ZCTAs.

## 7. Automated test checklist
- [ ] Published estimate and MOE are retained independently when one is missing.
- [ ] SE conversion and 90% confidence interval are correct.
- [ ] CV is correct and unavailable for zero/missing estimates.
- [ ] Derived-rate numerator and denominator use the correct table universe.
- [ ] Derived ratio/percentage MOE follows the selected Census handbook method.
- [ ] Combined MOE for two independent, non-overlapping estimates uses root-sum-square.
- [ ] Significance threshold is exactly the combined 90% MOE; equality is not flagged as exceeding it.
- [ ] Earlier dollar estimates and MOEs receive the same documented CPI factor.
- [ ] No inflation adjustment is applied to non-dollar measures.
- [ ] Missing geography, estimate, or MOE is never imputed.
- [ ] Source API values and selected ZCTA calculations are independently checked against Census responses.
- [ ] Interface labels distinguish estimates, MOEs, confidence intervals, percentage points, and statistical difference.
- [ ] Accessibility: uncertainty explanations are plain-language, keyboard accessible, high contrast, and readable at enlarged text sizes.

## 8. Release gate
The comparison dataset should remain a review artifact until all of the following are complete:
1. Measure formulas and universes have been checked against ACS table documentation.
2. Automated tests cover each formula and important missing-data edge cases.
3. Selected source values have been independently verified against Census API responses.
4. Dependency security review has been run against the committed lockfile.
5. The interface clearly communicates uncertainty and comparability limitations.
6. The owner explicitly approves connecting the dataset to the public interface.

## References
- ACS guidance for comparing 2024 ACS data: https://www.census.gov/programs-surveys/acs/guidance/comparing-acs-data/2024.html
- ACS General Handbook, Chapter 8: https://www.census.gov/content/dam/Census/library/publications/2018/acs/acs_general_handbook_2018_ch08.pdf
- ACS statistical testing instructions: https://www2.census.gov/programs-surveys/acs/tech_docs/statistical_testing/2025_Instructions_for_Stat_Testing_ACS.pdf
- BLS R-CPI-U-RS: https://www.bls.gov/cpi/research-series/r-cpi-u-rs-home.htm
- ACS PUMS documentation: https://www.census.gov/programs-surveys/acs/microdata/documentation.html