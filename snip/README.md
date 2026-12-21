# One Snip / Viens grieziens (onesnip.protu.lv)

One customer sits in the chair each day (Riga time). Everyone on the internet cuts the same hair, and everyone gets one snip. At midnight the portrait goes on the wall and the next customer sits down.

- `shared/`: used by the browser and by the server, no build step. `cast.js` customers, texts and the calendar (`BOOKED` holds special days, Santa is 24 December); `hair.js` growing and cutting; `draw.js` drawing; `text.js` interface in EN and LV.
- `server/server.js`: the shared head, live updates (SSE), link previews, wall. One log file per day in `SNIP_DATA`. Hashes of cookie and address are kept only until the day ends. `stats.json` has visits, visits from shared links, and shares per day; snips are the lines in the log.
- `site/`: the page.

Run: `npm install`, `npm run dev`, open http://localhost:8016. `SNIP_DAY=2026-12-24` picks a day. `?panelis` on localhost shows sliders for how the hair moves. Tests: `npm test`.

**Don't change a customer's hair (`cast.js` hair groups, `hair.js` growth) while that customer is in the chair or on the wall**: strands are numbered by growth order, and past days are redrawn from their snips. New customers are safe to add at any time. The rotation array decides future days only through its order, and each day stores its own customer.

Deploy: `C:\Users\nikit\server-setup\deploy-snip.ps1`. First setup: `setup-snip.sh`.
