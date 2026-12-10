# Start here

This guide takes you from the files in this folder to a live website, one step at a time. You do not need to know how to code. Each step says what to click or type and what you should see.

**What you are building:** one web page (Zip Lens) that anyone can open from a link. It is hosted for free on GitHub, in the account you already have.

**What it costs:** nothing. GitHub Pages, GitHub Actions and the Census key are all free.

**How long:** about an hour the first time.

---

## Step 1. Install two free programs

1. **Node.js.** Go to nodejs.org and download the "LTS" version. Open the file and click Next until it finishes. It runs the checks and builds the page.
2. **Visual Studio Code**, if you do not have it. Go to code.visualstudio.com, download it, and install it.

You do not need to install Git. VS Code can publish to GitHub for you.

## Step 2. Put the folder on your computer

1. Unzip the file you downloaded from Claude. You get a folder named `zip-lens`.
2. Move that folder to your Documents folder, so it is easy to find.
3. Open VS Code. Click File, then Open Folder, and choose the `zip-lens` folder.
4. Open the terminal inside VS Code: click Terminal at the top, then New Terminal. A box appears at the bottom. Everything you type in the next steps goes in that box.

## Step 3. Check that it works on your computer

Type this and press Enter. It downloads the small helper packages the page needs, such as the fonts and the PowerPoint maker. It takes a minute and you only do it once:

```
npm install
```

Then type:

```
npm test
```

You should see "pass" and "fail 0" near the end. Then type:

```
npm run build
```

You should see "Built dist/index.html". The `dist` folder also holds `fonts` and `vendor` folders. Keep them next to `index.html`, because the page uses them. Open the `dist` folder in the left panel, right-click `index.html`, and choose "Reveal in Finder" (Mac) or "Reveal in File Explorer" (Windows). Double-click the file. Your page opens in your browser. This is the real page. The PDF, PowerPoint and data download buttons work here, because this is your own copy.

If a command fails, copy the red message and send it to Claude. Do not paste your Census key.

## Step 4. Put it on GitHub

1. In VS Code, click the Source Control icon in the left bar. It looks like a branch with dots.
2. Click "Publish to GitHub". If it asks you to sign in, sign in as `amy-ai-transformation`.
3. Choose **Public repository**. Name it `zip-lens`. Public means anyone can see the code and the data sources, which is what you want for a project that cites its sources.
4. VS Code shows a list of files. Leave them all ticked. A file called `.env` is never uploaded, because the project blocks it.
5. Click OK. Your code is now at `github.com/amy-ai-transformation/zip-lens`.

## Step 5. Turn on the website

1. On github.com, open your `zip-lens` repository and click **Settings**, the last tab on the right.
2. In the left menu, click **Pages**.
3. Under "Build and deployment", set **Source** to **GitHub Actions**.
4. Click the **Actions** tab at the top. On the left, choose "Refresh data and publish", then click **Run workflow** and **Run workflow** again.
5. Wait about two minutes and refresh. A green check means the site is live.
6. Go back to Settings, then Pages. Your web address is shown at the top. It looks like `https://amy-ai-transformation.github.io/zip-lens/`. That is your link. Share that, not the Claude link.

Until you do Step 6, the run skips the data refresh and publishes the page as it is. The run's summary page shows a note, "Census refresh skipped". That is expected, not an error.

If you open the Actions tab right after Step 4, you may see one red X already. Publishing to GitHub starts the job before Pages is turned on, so that first try cannot publish. The run you start in this step replaces it.

## Step 6. Get a Census key and turn on the monthly refresh

1. Search for "Census API request a key" and open the Census Bureau page. Enter your name and email. The key arrives by email within a few minutes.
2. Never paste the key into a chat, a file in this folder, or a public place.
3. On github.com, open your repository, then Settings, then **Secrets and variables**, then **Actions**, then **New repository secret**.
4. Name: `CENSUS_API_KEY`. Secret: paste your key. Click **Add secret**.
5. To test it safely first, in the VS Code terminal run the dry run. It prints what would change and saves nothing:
   - Mac: `CENSUS_API_KEY=YOURKEY npm run refresh:dry`
   - Windows PowerShell: `$env:CENSUS_API_KEY="YOURKEY"; npm run refresh:dry`
6. Read the list. Small changes are normal. If something looks wrong, send Claude the printed table, but not your key.

From then on, the site refreshes itself on the first of every month. When the Census Bureau publishes a newer five-year release (usually in December or January), the refresh moves to it by itself, and the years shown on the page follow. A new year often moves numbers more than a normal month, so that run may stop and ask you to look (see "If something goes wrong").

## Step 7. Turn on the feedback link

1. In VS Code, open the `data` folder, then `site.json`.
2. Between the quotation marks after `feedbackUrl`, paste `https://github.com/amy-ai-transformation/zip-lens` with no slash at the end.
3. Save, then in the terminal type `npm test`, then `npm run build`.
4. In the Source Control panel, type a short message such as "Turn on feedback link", click Commit, then Sync Changes. The site updates itself in a couple of minutes.

## Update the benefit lines every year

The "Benefit lines" dashboard uses the federal poverty guidelines, SNAP and WIC limits, and the EITC limits. They change each year, usually in January and October. Each figure is in `src/index.template.html` near the words `FPL26` and `EITC26`. Ask Claude to refresh them from the official pages, then run `npm test` and `npm run build`.

## Update the state benefit lines every year

The state lines (Medicaid, SNAP, child care, housing, minimum wage, cash aid) live in `data/states.json`. Each state has its own source links. Ask Claude to re-read them from the official tables each January and October, then run `npm test` and `npm run build`. Puerto Rico, Guam, the U.S. Virgin Islands, the Northern Mariana Islands and American Samoa are there too, marked `"territory": true`. Their programs differ from the states (for example, Puerto Rico has a food block grant instead of SNAP), so each one also has its own `src` list of official pages and `glance` notes in plain words. Re-read those pages at the same time and update the numbers and the dates in the notes. Puerto Rico's own work credit (`localEitc`) changes each February, when Puerto Rico's tax agency, Hacienda, publishes a bulletin.

## Optional: count visits without tracking people

The page can count views with GoatCounter, a free, cookie-free counter for non-commercial projects. Check goatcounter.com for its current terms.

1. Sign up at goatcounter.com and choose a site code, such as `zip-lens`.
2. In VS Code, open `data/site.json` and put the code between the quotation marks after `goatcounter`.
3. Save, run `npm test` and `npm run build`, then Commit and Sync.

The page then loads one small script, and its privacy section updates by itself to say so. It does not record which ZIP codes people look up. GitHub's Insights, Traffic tab shows views of the repository only, not of the website.

## How to change something later

Whenever you or Claude change a file, the routine is the same: save the file, run `npm test`, run `npm run build`, open `dist/index.html` to look, then Commit and Sync in VS Code. The site republishes automatically.

## Before you share it widely

- Open your LinkedIn link on the page and make sure it works.
- Ask three to five people to try it, including one person who has lived this. Ask which three numbers they would challenge.
- Ask a fluent speaker to review the Spanish. It is a machine draft and says so. The words are in `data/es.json`.
- The folder includes an MIT license in your name (the `LICENSE` file). You can change it.

## Your own web address (optional)

A name like `zip-lens.org` costs about $10 to $15 a year. Buy it from any registrar, then in your repository go to Settings, Pages, and enter it under Custom domain. GitHub shows the exact records to add at the registrar.

## If something goes wrong

- **A red X after Run workflow.** Open the run and click the step with the red X. The message is in plain words. Send it to Claude.
- **"Stopping because some numbers moved a lot."** The refresh refuses to publish when a ZIP's poverty rate moves more than 3 points, or population or income moves more than 25%. If the new numbers are right, run the workflow again and tick "Accept large shifts in the numbers".
- **"Census refresh skipped" note.** There is no `CENSUS_API_KEY` secret yet, so the page was published with the numbers it already has. Do Step 6 to turn on the refresh. If you already did, check that the name matches exactly, including capitals.
- **"CENSUS_API_KEY is not set."** You ran the dry run without putting your key in front of the command. See Step 6, item 5.
- **The page did not update.** The page only republishes when the checks pass. Open the Actions tab to see why.
