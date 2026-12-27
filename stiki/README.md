# stiki: Agnese's sticker shop (stiki.protu.lv)

Static site built by `node stiki/build.mjs` into `dist-stiki/`. No dependencies.

- `shop.mjs`: products, prices (in cents), deals, delivery, seller details, and the `open` switch. Change the shop here.
- `src/`: `cart.mjs` (sums, shared with the server), `app.mjs` (cart, favourites, filters), `forms.mjs` (checkout, withdrawal), page templates, `style.css`.
- `img/s-*.webp`: **AI stand-ins, never the real products.** Replace with Agnese's drawings before opening.
- `pakomati.mjs`: refreshes the Omniva parcel locker list (`pakomati.json`); the deploy script runs it.

Tests: `node --test stiki/`. Deploy: `C:\Users\nikit\server-setup\deploy-stiki.ps1`.

## Before setting `open: true`

1. Real drawings and photos instead of the stand-ins; Agnese's photo; product list, prices and texts approved.
2. `seller` (name, registration or tax number, address, email) and `sendDays`. The build refuses to open without them.
3. A payment account and the order server connected.
4. The answer from VID on whether the surprise pack counts as a goods lottery.
5. Don't write "ūdensizturīgas" until it has been tested.
