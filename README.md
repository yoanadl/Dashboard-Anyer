# IT Anyer tracker

A static website for tracking IT work at the BMSS Anyer sites. It needs no server and no build step, so it runs on Vercel, GitHub Pages or any static host.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app |
| `store.js` | Saves edits in the browser (localStorage) |
| `data.json` | Workbook data: sites, assessment matrix, weekly history |
| `seed.json` | Shared copy of the saved data. Add it yourself (see below) |
| `vercel.json` | Stops browsers caching `seed.json` |

## How saving works

- Edits save in the browser you make them in. Other people and other devices do not see them.
- `seed.json` is the shared copy. A browser with no edits always loads the latest `seed.json`.
- A browser that has its own edits keeps them. When `seed.json` changes, that browser shows a prompt: **Load shared copy** or **Keep mine**.
- **Backup** downloads all saved data as `seed.json`. **Restore** loads a `seed.json` file into the browser.

## First setup

1. Open the tracker in claude.ai and select **Backup** in the top bar. This downloads `seed.json` with all your current jobs, projects, problems, logs, sites and assessment edits.
2. Put `seed.json` next to `index.html` in the repo.

Without `seed.json` the site opens read-only with the workbook data. Select **Restore** to load a backup into that browser.

## Updating the shared copy

1. Make your edits on the site.
2. Select **Backup**.
3. Replace `seed.json` in the repo with the downloaded file and commit. Vercel and GitHub Pages redeploy on push.

## Deploy on Vercel

1. Push this folder to a GitHub repo.
2. In Vercel, select **Add New → Project**, import the repo, keep Framework Preset on **Other**, and deploy. No build command or output directory needed.

## Deploy on GitHub Pages

1. Push this folder to a GitHub repo.
2. In the repo, go to **Settings → Pages**, set Source to **Deploy from a branch**, pick `main` and `/ (root)`, and save.

## Privacy

- PIC phone numbers are not in this site. `data.json` has them removed, and **Backup** leaves them out of `seed.json`, so neither file holds them. The workbook stays the only place they live.
- PIC names, sites and job notes are still in both files. Keep the repo private (Vercel can deploy from a private repo) and share the site link only with people who should see them.

