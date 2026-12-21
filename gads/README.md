# gads.protu.lv: a year of a city's weather as a knitted sweater

One knitted row = one day. The day's temperature picks between two neighbouring yarns, and the month's Latvian sign decides which stitches get the warmer one. Page in Latvian (`/`) and English (`/en/`).

| What | Where |
|---|---|
| Pattern, signs, yarns (shared by the page and the factory file) | `site/pattern.js` |
| Page | `site/app.js`, `site/style.css`, texts in `strings.mjs`, HTML in `build.mjs` |
| Nightly weather update, places | `server/update.py`, `server/places.json` |
| Files for the knitting machine + Printful draft order body | `server/factory.mjs` |

- Build `node gads/build.mjs`, preview `node gads/test/serve.mjs <data folder>`, tests `node --test gads/test/pattern.test.mjs`.
- Deploy: `C:\Users\nikit\server-setup\deploy-gads.ps1`. First setup: `setup-gads.sh`. Data lives in `/srv/gads/data`, outside the releases.
- Data: NOAA GHCN-Daily and GHCNh, both CC0, so commercial use is fine (Open-Meteo's free API is not). Timer `gads-update` runs at 03:40; log: `journalctl -u gads-update`. New place = a line in `places.json`: id, LV name, EN name, group, daily stations, [hourly station, first year], neighbours to borrow long gaps from.
- NOAA has whole days for only a few Latvian stations before 2009 (Rīga, Liepāja, Daugavpils, Gulbene, Kolka, Ainaži). A place starts at its first year with 330 own days; later gaps of a week or more come from a neighbour, and the page says so. Asking for an earlier date offers the neighbour.
- Yarn colours are Printful's 36 knitwear yarns, at most 4 per sweater.

## Before the first sale

1. A registered business and a payment provider.
2. A Printful account: ask its API for the print file sizes of product 860 and pass them to `factory.mjs --printfiles`; `order.json` has never been sent to Printful.
3. One sample sweater, to see how the rows and signs come out in real yarn (the page assumes one row per day; the machine's own row count is not published).
4. Returns: made to order for one person, so check the distance-selling exception and write it on the page.
