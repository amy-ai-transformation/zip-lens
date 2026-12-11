# Setup and publishing

This guide is for maintainers. It covers running Zip Lens locally, refreshing Census data, and publishing with GitHub Pages. It assumes a GitHub account and Node.js 20 or later.

## 1. Install the tools (once)

1. Install Node.js, the LTS version, from nodejs.org. Accept the defaults.
2. Unzip the project folder somewhere easy to find, such as your Documents folder.
3. Open VS Code, choose File, then Open Folder, and pick the `zip-lens` folder.
4. Open a terminal inside VS Code: Terminal, then New Terminal. Run the commands below there.

## 2. Check that it works

Install the helper packages the page needs (fonts and the PowerPoint maker). You only do this once:

```
npm install
```

Then run the tests and the build:

```
npm test
npm run build
```

`npm test` should end with `fail 0`. `npm run build` writes `dist/index.html`. Open that file in your browser to see the page. Keep the `fonts` and `vendor` folders next to it, because the page uses them.

## 3. Get a Census key and try the refresh

1. Request a free key from the Census Bureau's "Request a Key" page. It arrives by email. Keep it private and never put it in a file in this folder or in a chat.
2. Run one of these in the terminal, replacing `YOURKEY` with your key:
   - Mac or Linux: `CENSUS_API_KEY=YOURKEY npm run refresh:dry`
   - Windows PowerShell: `$env:CENSUS_API_KEY="YOURKEY"; npm run refresh:dry`
3. The dry run prints which numbers would change and writes nothing. Small changes are normal. If a ZIP code is missing or an error names an unknown variable, stop and open an issue (see below).

The first line of the output names the Census survey year it used. When the Census Bureau publishes a newer five-year release, usually in December or January, the refresh moves to it, and the page's years follow. Expect the large-change check to stop the job for review.

To compare trends, add `--trend`: `CENSUS_API_KEY=YOURKEY node scripts/refresh-census.mjs --dry --trend`. Only the poverty rate is compared, and only when the two periods do not overlap.

## 4. Publish on GitHub

1. In VS Code, open the Source Control panel and choose Publish to GitHub. Sign in if asked.
2. Choose a **public** repository so the code and data can be checked.
3. Make sure the file list does not include `.env` or any file containing your key. `.gitignore` already excludes `.env`.

## 5. Turn on automatic publishing

1. On github.com, open the repository, then Settings, then Pages. Under "Build and deployment", set Source to **GitHub Actions**.
2. Open Settings, then Secrets and variables, then Actions, and choose New repository secret.
3. Name it `CENSUS_API_KEY` (exact capitals) and paste your key as the value. GitHub never shows it again.
4. Open the Actions tab, choose "Refresh data and publish", and choose Run workflow. A green check means the site is live. Your address appears under Settings, then Pages.

Without the secret, the job skips the Census refresh, publishes the page as it is, and adds a note saying so. From then on, the job runs on the first day of each month.

## Troubleshooting

- **A red X on the first upload.** The first run can fail at the publish step if Pages is not yet turned on. Turn on Pages (step 5) and run the job again.
- **"Stopping because some numbers moved a lot."** The refresh stops when a ZIP's poverty rate moves more than 3 points, or its population or income moves more than 25%. That can be a real data change or a bug. Check the list. If the new numbers are correct, run the workflow again and tick "Accept large shifts in the numbers".
- **"CENSUS_API_KEY is not set."** On your own computer, the key was not given to the command. On GitHub, the secret name must match exactly.
- **The site did not update.** The page republishes only when the build step passes. Open the Actions tab to see the failing step.

## Turn on the feedback link (optional)

The "Tell me what is wrong" box works as copy-and-send. The "Open as a GitHub issue" link stays off until the page knows your repository address.

1. Open `data/site.json`.
2. Between the quotation marks after `feedbackUrl`, enter your repository address, for example `https://github.com/YOURNAME/zip-lens`, with no slash at the end.
3. Save, run `npm run build`, and publish as usual.

Anyone who uses that link posts a public issue under their own GitHub account, and the page says so first.

## Your own web address (optional)

A custom domain costs about $10 to $15 a year from any registrar. In the repository, go to Settings, then Pages, and enter it under Custom domain. GitHub shows the records to add at your registrar.

## Adding more data sources later

The Census key is the only key the site needs. Other public sources that offer free keys, such as the Bureau of Labor Statistics, go into the same Secrets area under their own names, and only when that source is connected.

## Keeping the benefit lines current

The benefit lines change each year, usually in January and October. The federal figures are in `src/index.template.html` near the words `FPL26` and `EITC26`. The state and territory figures are in `data/states.json`, and each entry names its sources. Puerto Rico, Guam, the U.S. Virgin Islands, the Northern Mariana Islands and American Samoa are marked `"territory": true`. Their programs differ from the states, so each also has its own `src` list of official pages and `glance` notes in plain words, with dates inside the text. Re-read those pages at the same time. Puerto Rico's own work credit (`localEitc`) changes each February, when Puerto Rico's tax agency, Hacienda, publishes a bulletin. After any change, run `npm test` and `npm run build`.
