# Zip Lens

A ZIP code lookup that puts poverty, income, health, history and action in one place, built only from public data. Every figure on the page shows its source, date and margin of error.

Zip Lens is a working name. Check it against existing tools and trademarks before you commit to it.

## What is in this folder

| Path | What it is |
|---|---|
| `src/index.template.html` | The whole page, with placeholders where the data and the Census survey year go |
| `data/zips.json` | The 20 sample ZIP codes and the Census survey year they come from. The monthly refresh updates this file |
| `data/states.json` | Benefit lines for 50 states, DC, Puerto Rico and four other territories (Medicaid, SNAP, child care, housing, minimum wage, cash aid, state tax credits). Read by hand from official tables, so it is refreshed by hand |
| `data/es.json` | The Spanish dictionary. Spanish for every section of the page. Source titles and dataset names stay in English. Machine draft |
| `data/map.json` | The US map shapes, drawn from public Census boundary files |
| `data/site.json` | Site settings: the feedback link and an optional cookie-free page counter (`goatcounter`) |
| `scripts/build-site.mjs` | Joins the template and the data into `dist/index.html`, and copies the fonts and the PowerPoint library next to it |
| `scripts/refresh-census.mjs` | Pulls fresh numbers from the Census Bureau API |
| `scripts/refresh-all-zips.mjs` | Builds the files in `data/zcta/` that let the page look up any ZIP code |
| `.github/workflows/refresh-and-publish.yml` | The monthly job that refreshes, tests and publishes |
| `tests/` | Checks that run automatically before every publish |
| `LICENSE` | MIT license for the code. The public data keeps its publishers' terms |

## What is real and what is not yet

- **Real:** the page, six dashboards (compare ZIP codes, two places side by side, benefit lines, then and now, what it costs to live, the nation in 2025), a place story panel, a guided tour, the 20 ZIP codes of Census data, CDC estimates for 18 of them, the history timeline, thirteen life stories and eight research findings (each read from one source page, so confirm before quoting), a follow-the-money map, the data index, and the audit, scam and sales tax sections. Also benefit lines for all 50 states and DC, a place story for each of the 20 ZIP codes, and the Spanish version (a draft that covers every section). Also the "What works" table (four studies, including ones that found no effect), the national trend figures, the local jobs and training links, and the lenses on misinformation (including faith-based scams), hygiene, living conditions and pets. All numbers have a source on the page.
- **Links:** in December 2026 every outside link was opened and checked, except a handful of sites that refuse automated readers (CareerOneStop, Congress.gov, findhelp.org, CRS Reports, Regulations.gov, usa.gov, the Urban Institute debt map, the FCC broadband map and the Census Reporter national profile). Those are real government or nonprofit sites, but open them yourself before you share. Government sites change, so re-check every link before a launch.
- **Known limits, already stated on the page:** the pet-surrender survey is undated, the housing survey gives income and not poverty status, and the BLS working-poor figures live in tables on the BLS page, so the page cites them without quoting a number.
- **Trends by ZIP are built but not connected.** The page shows "Not connected yet" until `refresh:dry` is run with `--trend` and the earlier-period numbers are saved. ZIP boundaries are redrawn after each census, so an older boundary may not match a newer one. I have not checked which Census release uses which boundary. The `--trend` option is untested against the live API.
- **Not tested against the live Census API.** The refresh script is tested with made-up responses only. Your first step after setup is a dry run (Part 3), which compares what the Census returns with what the page already shows. If the two disagree by more than a rounding difference, tell Claude and paste the printed table, but not your key.
- **Link only:** wages, rent, child care, crime, federal dollars and some other topics link to the nearest public source and show no ZIP-level numbers, and the page says so.
- **Spanish:** every section has a Spanish version, shown with a draft banner until a fluent reader reviews it. Source titles and dataset names stay in English, and the downloads (CSV, JSON, PDF, PowerPoint) are in English.
- **State benefit lines:** 50 states and DC, plus Puerto Rico, Guam, the U.S. Virgin Islands, the Northern Mariana Islands and American Samoa (`"territory": true`). The territories run several programs under different rules, so they show fewer lines and carry their own source list and plain-language notes, which also need re-reading each January and October. Puerto Rico's Crédito por Trabajo amounts come from a Hacienda bulletin each February. Each state's figures come from official tables (HHS, USDA, the Federal Register, KFF, the Department of Labor and the state's own agencies). Re-read them every January and October.
- **Any ZIP code:** type any US ZIP code to see its Census figures, CDC health estimates, town, county, state benefit lines and a map dot. The monthly job downloads these for all of the roughly 33,000 Census ZIP areas into `data/zcta/` (`scripts/refresh-all-zips.mjs`), and the page loads only the small file for the first three digits typed. Only the 20 samples have hand-written notes, place stories and history entries, and the dashboards still compare the 20 samples. ZIP codes used only for post office boxes have no Census ZIP area, and the page says so. When CDC publishes its next yearly PLACES release, update `PLACES_DATASET` at the top of that script.
- **Not yet built:** the CDC refresh for the 20 samples (only Census refreshes automatically), ZIP-level rent, vehicle and internet figures, and accessibility testing with real people.
- **The refresh only touches Census numbers.** CDC figures and the history text stay as written until we add them.

## Part 1. Set up your computer (once)

1. Install Node.js, the "LTS" version, from nodejs.org. Accept the defaults.
2. Unzip this folder somewhere easy, such as your Documents folder.
3. Open VS Code. Choose File, then Open Folder, and pick the `zip-lens` folder.
4. Open the terminal inside VS Code: Terminal menu, then New Terminal. Every command below goes there.

## Part 2. Check that it works on your computer

The first time, download the helper packages the page needs (the fonts and the PowerPoint maker). It takes a minute and you only do it once:

```
npm install
```

Then:

```
npm test
npm run build
```

`npm test` should end with "fail 0". `npm run build` makes `dist/index.html`. Open that file in your browser to see the page.

## Part 3. Get a Census key and try the refresh

1. Request a free key at the Census Bureau's "Request a Key" page. It arrives by email. Keep it to yourself and never paste it into a chat or a file in this folder.
2. In the VS Code terminal, run one of these, replacing `YOURKEY` with your key.
   - Mac or Linux: `CENSUS_API_KEY=YOURKEY npm run refresh:dry`
   - Windows PowerShell: `$env:CENSUS_API_KEY="YOURKEY"; npm run refresh:dry`
3. It prints which numbers would change, and writes nothing. Read the list. Small changes are normal. If a ZIP code is missing or an error mentions an unknown variable, stop and ask Claude.
4. The first line it prints names the Census year it used. When the Census Bureau publishes a newer five-year release (usually in December or January), the refresh moves to it by itself, and the page's years and date ranges follow. A new year often moves numbers more than usual, so expect the "numbers moved a lot" check to ask you to look.
5. Then try the trend option the same way, adding `--trend`: `CENSUS_API_KEY=YOURKEY node scripts/refresh-census.mjs --dry --trend`. It compares the 2015 to 2019 period with the current one. Only the poverty rate is compared, and only when the two periods do not overlap.

## Part 4. Put it on GitHub

1. In VS Code, click the Source Control icon in the left bar, then "Publish to GitHub". Sign in if it asks.
2. Choose a **public** repository, so the data and code can be checked by anyone. The name `zip-lens` works.
3. Make sure the list of files it offers does not include `.env` or any file with your key in it. This project's `.gitignore` already blocks `.env`.

## Part 5. Turn on the automatic publishing

1. On github.com, open your repository and click Settings, the last tab on the right.
2. In the left menu, click Pages. Under "Build and deployment", set Source to **GitHub Actions**.
3. In the left menu, open Secrets and variables, then Actions. Click New repository secret.
4. Name it `CENSUS_API_KEY`. Paste your key in the Secret box. Click Add secret. GitHub will never show it again. You can skip this for now: without the secret, the job skips the refresh, publishes the page as it is, and shows a note saying so.
5. Click the Actions tab, choose "Refresh data and publish" on the left, then Run workflow. Wait a few minutes. A green check means your site is live. The address appears in the deploy step and under Settings, then Pages.

From then on, the job runs by itself on the first of each month.

## When something goes wrong

- **A red X and an email from GitHub.** Open the run and look at the step that failed. The message is written in plain words.
- **"Stopping because some numbers moved a lot."** The refresh refuses to publish when a ZIP's poverty rate moves more than 3 points, or population or income moves more than 25%. That can be a real change (a new data year) or a bug. Look at the list. If the new numbers are right, run the workflow again by hand and tick "Accept large shifts in the numbers".
- **"CENSUS_API_KEY is not set."** You ran the refresh on your own computer without the key. On GitHub, a missing secret does not fail the job: the refresh step is skipped with a note. If you did add the secret and still see the note, the name must match exactly, including capitals.
- **A red X on the very first upload.** Publishing to GitHub starts the job before Pages is turned on, so that first run fails at the publish step. Turn on Pages (Part 5) and run the job by hand. Later runs are fine.
- **The site did not update.** The page only republishes when the build step passes. Open the Actions tab to see why.

## Turn on the feedback link

The "Tell me what is wrong" box always works as copy-and-send. The "Open as a GitHub issue" link stays off until you tell the page where your repository is.

1. Open `data/site.json`.
2. Between the quotation marks after `feedbackUrl`, paste your repository address, for example `https://github.com/YOURNAME/zip-lens`. No slash at the end.
3. Save, then run `npm run build` and publish as usual.

Anyone who uses that link posts a public issue under their own GitHub account, and the page says so before they click. Keep the address pointing at a repository you are willing to have public.

## Adding more keys later

The free Census key is the only key the site needs, and it is stored only as the `CENSUS_API_KEY` secret on GitHub, never in a file. Other public sources, such as the Bureau of Labor Statistics and Congress.gov, offer free keys. Each one goes in the same Secrets area under its own name, and only when we connect that source.

## Before you share it widely

1. On December 9, 2026, all 20 ZIPs were compared with their Census Reporter profile pages. Population, income, poverty rate and margins of error matched, and each place name matched a free public ZIP code lookup. Repeat the check after the first Census refresh.
2. Several history entries come from reference pages and are marked "confirm before citing". Replace them with primary or scholarly sources.
3. The Spanish version is a machine draft, labeled as unreviewed. Have a fluent volunteer review it. The dictionary is `data/es.json`, and the volunteer can edit the Spanish side of each line.
4. Send it to a few people, including at least one expert reviewer, and ask which three numbers they would challenge.
5. The published site hosts its own fonts, so visitors do not contact Google. The copy built with `--standalone` and the `--preview` copy still load Google Fonts, and the About section describes the published site.
6. Re-open the links listed under "Links" above, and compare the Leon County school tax results on the page (from WTXL and WCTV reports) with the official count from the Supervisor of Elections.
7. Keep the page written for visitors. Planning notes and discussion do not belong in this folder or on the page.

## Data sources and licenses

Census Bureau ACS (public domain), CDC PLACES (public), US map shapes built from the `us-atlas` project, which derives from Census boundary files (check its license before redistributing), and the fonts Bricolage Grotesque and DM Sans (SIL Open Font License), installed from the Fontsource packages and published with the site, so visitors do not contact Google. The code is under the MIT license in `LICENSE`.
