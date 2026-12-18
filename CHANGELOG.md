# Changelog

Releases are named by the date the data files were last refreshed (`YYYY.MM.DD`). Each release of the dataset in `downloads/` carries that version in `metadata.json`. Changes to the site that do not change the data are not listed here.

## 2026.12.10
First versioned release of the downloadable dataset.

- `zip-lens-zcta.csv` and `.parquet`: every ZIP Code Tabulation Area (ZCTA), 33,772 rows. Census ACS 2020 to 2024 5-year estimates with 90% margins of error and coefficients of variation, and CDC PLACES 2025 release estimates with 95% confidence limits.
- `zip-lens-zcta-percentiles.csv` and `.parquet`: exact national and within-state percentile of each ZCTA for 16 measures (mid-rank, point estimates, every ZCTA counted once).
- `data-dictionary.csv` and `.json`: every column with its label, unit, ACS table and variable IDs, formula, universe and margin-of-error method.
- `metadata.json`: version, vintages, row counts, checksums, licence and suggested citation.
- Licence: the compiled dataset is released under CC BY 4.0.

### Known limits of this release
- No change-over-time columns. The 2015 to 2019 versus 2020 to 2024 comparison is built separately (`data/comparison/`) once the refresh workflow has run with the Census API key.
- Percentiles use point estimates and do not use the margins of error.
