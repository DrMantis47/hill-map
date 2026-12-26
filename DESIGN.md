# Longboard hill map design doc

Dec 24, 2026

Part 1 is a setup that works for any small website. Part 2 describes this project: a map of downhill streets for longboarding in Longmont, Colorado.

## How to use this doc

You describe what you want, and Codex, the coding assistant in the ChatGPT desktop app, writes the code and publishes it. You never need to edit code.

- **First time:** do “One-time computer setup” in Part 1. Then put this document’s file in your project folder, open that folder in Codex and send the message below.
- **Next time:** open the same project and say “Carry on with the next step.”

```text
I'm a beginner and I won't be editing code. The design document for this project is the .md file in this folder. Read all of it, then do setup step 1 only. When it's done, tell me in plain words what you did and what I should look at, then wait for me.
```

**For a different project:** keep Part 1 as it is. Rewrite Part 2 for the new project, keeping its “Project values” table and its build steps, numbered from 5. Then change the first paragraph of this doc. `REPO-NAME` in Part 1 is filled in from that table.

## Part 1: Infrastructure (reuse for any project)

### One-time computer setup

This takes one sitting on a Windows PC, and it’s easier with someone who has done it before.

1. Create a free account at [github.com](https://github.com).
2. Install ChatGPT from the Microsoft Store, sign in and choose Codex. If Codex isn’t offered on your account, stop here, because the rest depends on it.
3. Open PowerShell from the Start menu and run these one at a time:

```text
winget install --id Git.Git
winget install --id OpenJS.NodeJS.LTS
winget install --id GitHub.cli
```

4. Close PowerShell and open it again. Run these to sign in to GitHub through your browser:

```text
gh auth login --hostname github.com --git-protocol https --web --scopes workflow
gh auth setup-git
```

5. Make an empty project folder outside OneDrive, such as `C:\Projects\my-project`. Restart the ChatGPT app and add that folder as a project in Codex.
6. Under the message box, choose “Ask for approval”.

Codex will ask before it uses the internet. Say yes when it wants to install packages, download map data or send work to GitHub. If you don’t understand a request, ask Codex to explain it first. Say no to anything that changes files outside the project folder.

### Tools

- Plain JavaScript. No React, no TypeScript, no server.
- Vite builds the site.
- Tailwind CSS does the styling, set up with its [Vite plugin](https://tailwindcss.com/docs/installation). Use its classes, with no custom CSS or inline styles.
- Codex writes and runs the code on your PC. The code is kept in a public GitHub repo.
- GitHub Actions publishes to GitHub Pages on every push to `main`.
- Configure Dependabot to check npm and GitHub Actions weekly, with a two-day cooldown for version updates in both ecosystems. Security updates are not delayed by this setting.

### Files every project has

```text
DESIGN.md               this document
AGENTS.md               standing rules for Codex
PROGRESS.md             finished steps
package.json            scripts: dev, build, preview
package-lock.json       made by npm install, committed
vite.config.js          base: '/REPO-NAME/' and the Tailwind plugin
index.html
src/main.js
src/style.css           only: @import "tailwindcss";
public/                 files the page loads, such as data
public/favicon.svg      the browser tab icon
.github/workflows/deploy.yml
.github/dependabot.yml  npm and github-actions, weekly
.gitignore              node_modules, dist
```

- `package.json` must list every package, and `package-lock.json` must be committed, or the deploy fails.
- Packages the page itself uses are dependencies. The rest, including Vite and Tailwind, are devDependencies.
- Load files from `public` using `import.meta.env.BASE_URL`, or the published site won’t find them.

* Make `favicon.svg` a simple, small drawing, and link it in the `<head>` of `index.html` with `<link rel="icon" href="/favicon.svg">`. Vite adds the deployment base path to HTML asset URLs.

### Rules for Codex

Codex reads `AGENTS.md` at the start of every chat. Put exactly this in it:

```text
- The owner is a beginner who does not edit code. Do the work yourself.
- Read DESIGN.md first and follow its decisions. If something is missing, choose the simplest option and say so.
- Do one numbered step at a time, then stop and wait.
- Before saying a step is done, run npm run build (once it exists) and check the result yourself.
- After each step, commit and push to main. Wait for the deploy, and fix it if it fails.
- Then explain in a few plain sentences what changed, and give the link and what to look at.
- Tick off finished steps in PROGRESS.md, so a new chat knows where to continue.
- Before asking for approval, say in plain words what it is for.
- Never commit passwords or keys. Never force-push, or delete the repo.
- If the owner asks for a design change, update DESIGN.md too.
- Configure Dependabot with a two-day cooldown for version updates for every package ecosystem.
```

### Deploy workflow

- Runs `npm ci` and `npm run build` on the current Node LTS, then publishes the `dist` folder.
- Uses checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5 and deploy-pages v5.
- Needs the permissions `contents: read`, `pages: write` and `id-token: write`.

* Deploys in the `github-pages` environment, with `concurrency` group `pages` and `cancel-in-progress: false`, so two quick pushes don’t collide.

### Setup steps

Codex does these in order, then continues with step 5 in Part 2. You check each “Done when” before saying to carry on.

1. Rename this document’s file to `DESIGN.md` and create `AGENTS.md` and `PROGRESS.md`. Set this repo’s Git name and GitHub no-reply email. Use `gh` to create the public repo, push to `main` and set the Pages source to GitHub Actions. **Done when** you can open the repo’s link and see the files.
2. Set up Vite, Tailwind and `.gitignore`, with a starter page that shows the project title and has its favicon. **Done when** Codex opens the page on your PC and you see the title.
3. Add the deploy workflow. **Done when** the starter page loads at your public address, on your phone too.
4. Add Dependabot with weekly checks and a two-day cooldown for version updates. **Done when** the repo shows `.github/dependabot.yml`. Later, ask Codex to handle its update requests.

Free accounts have a usage limit. If you reach it, come back later and say “Carry on with the next step.” Your files stay on your PC.

### If something breaks

Tell Codex what you see, or give it a screenshot. The fixes below are for Codex unless they say otherwise.

| What you see | What to try |
| --- | --- |
| Published page is blank | Check `base` in `vite.config.js` matches the repo name exactly |
| A file from `public` is not found when published | Load it using `import.meta.env.BASE_URL` |
| Deploy fails at the Pages step | Set Pages Source to GitHub Actions, then rerun |
| Any other deploy failure | Read the failed run with gh run view --log-failed |
| Codex can’t find Git, Node or gh | You: close and reopen the ChatGPT app |
| GitHub refuses a push or says you’re signed out | You: repeat step 4 of the computer setup |

## Part 2: Design (this project only)

### What we’re building

A web map of Longmont and Loveland, Colorado, that highlights downhill stretches worth longboarding. A stretch is a chain of connected road that keeps going downhill. Everything else stays as faint gray lines. Not in this version: accounts, saved routes or search.

### Project values

| Value | This project |
| --- | --- |
| `REPO-NAME` | hill-map |
| Title | Longmont hills |
| Added dependency | `leaflet` (draws the map) |
| Added devDependency | `geotiff` (reads elevation) |
| Added script | `npm run data` runs `scripts/build-data.js` |
| Added to `.gitignore` | `roads-raw.json`, `stops-raw.json` |

These project files go with the ones in Part 1:

```text
town.config.js          town name and map box, using export default
src/main.js             map, controls, buttons, popups
src/runs.js             joins pieces into stretches
src/basemaps.js         Street and Satellite
scripts/build-data.js   makes the road data
public/roads.geojson    made by the script, committed
```

The Longmont map box is approximate: south 40.12, west -105.18, north 40.22, east -105.05. For a different town, change the box in `town.config.js` and in both queries below (south, west, north, east), plus the title and the opening view.

### Get the map data

You do this part, in the browser on your PC. Download two files and put them in the project folder.

1. [Open the road query](https://overpass-turbo.eu/?Q=%5Bout%3Ajson%5D%5Btimeout%3A90%5D%3Bway%5B%22highway%22~%22%5E%28primary%7Csecondary%7Ctertiary%7Cunclassified%7Cresidential%7Cliving_street%7Ccycleway%29%24%22%5D%2840.12%2C-105.18%2C40.22%2C-105.05%29%3Bout%20geom%3B&R). Let it finish, choose Export, download the raw OSM data, and name it `roads-raw.json`.
2. [Open the stop sign query](https://overpass-turbo.eu/?Q=%5Bout%3Ajson%5D%5Btimeout%3A60%5D%3Bnode%5B%22highway%22~%22%5E%28stop%7Ctraffic_signals%29%24%22%5D%2840.12%2C-105.18%2C40.22%2C-105.05%29%3Bout%3B&R). Export it the same way as `stops-raw.json`.

If the server says “duplicate query” or is busy, wait a few minutes.

### Data script

The script never calls the road server; it only reads the two downloaded files.

1. Read `roads-raw.json` and `stops-raw.json`. If one is missing, stop and say which.
2. Skip any road whose `bridge` or `tunnel` tag is present and not `no`, because ground elevation is wrong there.
3. Get elevation with one request to the [USGS 3DEP service](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) `exportImage` endpoint: `f=image`, `format=tiff`, `pixelType=F32`, `bboxSR=4326`, `imageSR=4326`, `bbox` as west,south,east,north, `size=1300,1000`. Values are meters. The server may return a wider area, so take the bounds from the GeoTIFF itself. If the request fails, wait and try later.
4. Cut each road into equal pieces. The number of pieces is the road’s length ÷ 50 m, rounded, at least 1. Skip pieces under 20 m, which drops only very short roads.
5. Read elevation at both ends of each piece by blending the four nearest pixels (bilinear). Skip pieces with missing values.
6. Store each piece’s coordinates from the high end to the low end, rounded to 5 decimals.
7. Save name, road type (`highway`), surface, length, grade (elevation change ÷ length × 100), elevation change, downhill compass direction and a `stop` flag. Lengths and elevations are in meters. Set the flag if a stop sign or light lies on the piece, within 1 m.

### Which stretches get highlighted

| Setting | Default | Adjustable on screen |
| --- | --- | --- |
| Shortest stretch | 500 ft | 200 to 2,000 ft, in steps of 100 ft |
| Minimum grade all the way | 3% | 2% to 8%, in steps of 0.5% |
| End a stretch at stop signs and lights | On | On or off |
| Hide primary and secondary roads | On | On or off |
| Skip unpaved roads | Always | No |

- Every piece in a stretch must meet the minimum grade.
- A usable piece meets the minimum grade, is paved and is not a hidden busy road. A piece can lead into a usable piece that starts where it ends. Pick one with the same street name, at any angle (unnamed roads don’t count as a match). Otherwise pick the smallest turn under 45 degrees. A piece is used only once, and a stretch’s length is the sum of its pieces.
- Start each stretch at its top: begin with pieces that have no usable piece leading down into them, then handle any left over. Starting partway down breaks long hills into short ones.
- With the stop setting on, a stretch that reaches a piece with the `stop` flag includes that piece and ends there.
- Unpaved means `surface` is unpaved, gravel, fine\_gravel, compacted, dirt, earth, ground, grass, sand, mud, clay or pebblestone. A missing tag counts as paved.
- Hidden busy roads and unpaved roads still show as faint gray lines.

### Look and content

| Average grade of the stretch | Color | Line width |
| --- | --- | --- |
| Under 6% | Yellow | 4 px |
| 6% to under 10% | Orange | 6 px |
| 10% and up | Red | 8 px |

- Road colors and widths are set in JavaScript. Leaflet’s own stylesheet stays. Everything else uses Tailwind.
- A white dot marks the top of each stretch. Other roads are faint gray.
- Buttons list the 12 best stretches (highest length × average grade), showing name, length and average grade.
- Tapping a stretch or its button shows name, length, average grade, drop and downhill direction. Show lengths and drops in feet.
- A visible switch offers two backgrounds:
  - Street, in grayscale: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`
  - Satellite, with `maxNativeZoom` 16: `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}`
- Credit OpenStreetMap contributors, and USGS for elevation and imagery.
- The full safety note reads: “Shows steepness only, not whether a road is safe or legal to ride.” The short one reads: “Steepness only. Not a safety check.”
- Stop signs in OpenStreetMap are likely incomplete, so check in person.

* The favicon is a simple hill.

### Responsive layout

The map fills the screen, and on a phone the settings stay hidden until asked for. Build the phone layout first, then widen it with Tailwind’s `md:` classes.

| Part | Phone (under 768 px wide) | Wider screens (768 px and up) |
| --- | --- | --- |
| Header | One line: title and match count | Same, at the top of a left sidebar |
| Best stretches | One swipeable row under the header | A vertical list in the sidebar |
| Street / Satellite switch | Small, top right of the map, below the stretch row | Small, top right of the map |
| Filters | A “Filters” button in a bottom bar opens a panel | Always visible in the sidebar |
| Legend | Inside the filter panel | Bottom of the sidebar |
| Safety note | Short note always visible in the bottom bar, on one line; full note in the filter panel | Full note at the bottom of the sidebar |

**On a phone**

- Use `h-dvh` for the page height. In portrait, with the panel closed, the header, stretch row and bottom bar together cover no more than 25% of the height.
- The open panel sits over the bottom bar, covers no more than half the screen and scrolls. A Close button and tapping the map both close it.
- Tapping a stretch button also closes the panel.

**On every screen**

- Open centered on 40.17, -105.105 at zoom 13. Don’t shrink the view to fit every road.
- Tapping a stretch button zooms to the stretch.
- The map updates while sliders move.
- Controls have touch targets at least 44 px tall.
- Map credits stay visible and never overlap the bottom bar.
- After a size change, call `map.invalidateSize()`. Use whole zoom levels, to avoid lines between tiles.

* Keep Leaflet’s plus and minus zoom buttons at the top left of the map, clear of the header and stretch row. They are exempt from the 44 px rule.

### Build steps

Finish setup steps 1 to 4 in Part 1 first.

5. Replace the starter page with a full-screen map that has both backgrounds, the switch and the credits. **Done when** `npm run dev` and your public address both show the map, and you can switch backgrounds.
6. Ask the owner to download the two data files, then write and run the data script. **Done when** `public/roads.geojson` is made and Codex tells you how many road pieces it holds.
7. Add stretches, filters, buttons and popups. **Done when** Longmont shows 40 to 55 stretches at the defaults. The count is at the top of the page.
8. Apply the responsive layout. **Done when** on a phone, the filters are hidden until opened and nothing is cut off in portrait or landscape.
9. Check three hills you know in person. **Done when** the map matches what you’d expect.
10. Add Loveland, Colorado, as a second location. Provide a city selector that changes the map view and road data. Start in Longmont. Loveland uses the box south 40.36, west -105.17, north 40.46, east -105.04, centered at 40.40, -105.08 at zoom 13. Keep separate generated road files for each city.
