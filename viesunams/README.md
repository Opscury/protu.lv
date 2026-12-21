# viesunams: guest house site template

Live sample: https://viesunams.protu.lv (invented guest house, `demo: true`, noindex). Offer page: `/majaslapa-viesu-namam/`.

- `house.mjs`: everything that belongs to one guest house (texts LV/EN, rooms, prices, season, colours). A new client = a copy of this file plus their photos in `photos/` (480, 960 and 1600 px wide webp, listed in `photos/photos.mjs`).
- `src/`: shared code. `booking.mjs` (dates, prices, free nights; no DOM), `app.mjs` (calendar and request form), `ui.mjs` (interface texts), `style.css`.
- `build.mjs`: `node viesunams/build.mjs` writes `dist-viesunams/`. No dependencies.
- `server/ical_sync.py`: calendar sync for a real client. Reads the iCal links of Booking.com, Airbnb and the owner's Google Calendar, writes `brivs.json` for the site and one `.ics` per portal to import back.

Tests: `node --test viesunams/test.mjs` and `python3 viesunams/server/test_ical_sync.py`.
Deploy the sample: `C:\Users\nikit\server-setup\deploy-viesunams.ps1`.

## For a real client

Set `demo: false`. Then the sample bar, the owner section and the invented bookings disappear, and the site needs:
1. `availabilityUrl` served from the sync output (cron every 30 minutes), or an empty `{"rooms":{}}` file if the package has no sync and the owner confirms by hand.
2. `formEndpoint`: a POST that emails the JSON (`subject`, `body`, `email` as reply-to). The Meiju contact service (`meiju-kontakts`) is the pattern; it is not included here yet.

Photos in the sample are under the Unsplash License; authors are listed in the site footer.
