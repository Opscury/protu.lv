# stiki: Agnese's shop Nevajag (stiki.protu.lv, later nevajag.lv)

Static site built by `node stiki/build.mjs` into `dist-stiki/`. No dependencies.

- `shop.mjs`: products, prices (in cents), deals, delivery, seller details, and the `open` switch. Change the shop here.
- `src/`: `cart.mjs` (sums, shared with the server), `app.mjs` (cart, favourites, filters), `forms.mjs` (checkout, withdrawal), page templates, `style.css`.
- `img/s-*.webp`: **AI stand-ins, never the real products.** Replace with Agnese's drawings before opening.
- `pakomati.mjs`: refreshes the Omniva parcel locker list (`pakomati.json`). Run it by hand now and then, commit the result.
- `server/`: order server (Node 20, no dependencies; mail goes out through Python's smtplib). See below.

Look (29 Dec 2026): everything is a tear-off ticket. The logo is `src/logo.svg` (NE and VAJAG are separate groups, coloured from CSS), the tab icon is `img/ikona.svg`. "VAJAG" is the add-to-cart button: NE tears off when it is pressed. Headings: Bricolage Grotesque Condensed 800. The surprise pack picture carries the Nevajag logo.

Tests: `node --test stiki/test.mjs stiki/server/server.test.mjs`. Deploy: `C:\Users\nikit\server-setup\deploy-stiki.ps1`.

## Before setting `open: true`

1. Real drawings and photos instead of the stand-ins; Agnese's photo; product list, prices and texts approved.
2. `seller` (name, address, email, phone), Agnese's photo (`@@FOTO@@` in `src/home.mjs`) and `sendDays`. The build refuses to open without them. This repo is public, so only what may be public goes in here.
   - `regNo` stays empty until VID or PTAC says whether the shop must show it: a self-employed person's number is their personal code. The build rejects anything that looks like one. MakeCommerce may ask for the number; give it to them in their form, not on the site.
   - The shop's web address has to be registered with VID before the first sale.
3. A payment account and the order server connected (next section).
4. The answer from VID on whether the surprise pack counts as a goods lottery.
5. Don't write "ūdensizturīgas" until it has been tested.

## Connecting payments (MakeCommerce)

The server recomputes every sum from `shop.mjs`, sends the buyer to MakeCommerce's own page, and marks an order paid only on a correctly signed message with the right amount. Then it emails the buyer and the seller. Orders are JSON files in `/var/lib/stiki-veikals/pasutijumi`; unsent mail waits in `pasts/` and is retried every 2 minutes. Refunds are made in the MakeCommerce portal.

Installed on the VPS on 29 Dec 2026 by `C:\Users\nikit\server-setup\setup-stiki-veikals.sh`, running closed and without keys (it answers "not open" to every order). `deploy-stiki.ps1` updates the page and the server together. To connect:

1. Fill in `/srv/stiki-veikals/.env` (root:stiki-veikals, 640, never in git): `MC_SHOP_ID`, `MC_SECRET`, `EMAIL_HOST`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `MAIL_FROM`. For their test system add `MC_HOST=https://api.test.maksekeskus.ee`; the public test shop is on https://makecommerce.net/test-environment/.
2. `systemctl restart stiki-veikals`, then `journalctl -u stiki-veikals -n 3` says what is still missing.
3. Set `open: true` and deploy. With `open: true` the server refuses to start without all keys.
4. Set the bank names on the checkout page (`src/pages.mjs`, `.pays`) to what the account really offers.
5. Place one real order, then refund it. Back up `/var/lib/stiki-veikals`.
