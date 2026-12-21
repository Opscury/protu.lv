# saule.protu.lv: Saules dzirnavas

Saules sistēma Zemgalē. Saule ir nodegušās Mūrmuižas ūdensdzirnavas Vilcē, planētas ir tur, kur tās šodien patiešām ir (Astronomy Engine), viss vienā mērogā, 1 : 134 miljoni.

Mērogu un pagriezienu nosaka viena izvēle failā `src/sky.ts`: 24. jūnijā Zeme ir Vilces pilskalnā. No tā izriet, ka Saule ir 10,4 m (drupas ir 16 m platas) un gaisma kustas 2,23 m/s.

- `index.html`, `src/main.ts`: karte, laika slīdnis, planētu kartītes, «Esmu klāt», tava māja
- `skrien.html`, `src/race.ts`, `src/run.ts`: skrējiens pret gaismu ar GPS, ātruma kalkulators
- `druka.html`, `src/print.ts`: planētas īstajā izmērā uz A4

Bez servera koda, atslēgām un svešiem servisiem. Noķertās planētas stāv tikai pārlūkā.

## Palaist

```
npm i --include=dev
npm run dev        # ?panelis = slīdņi ievadam, akmenim un laika ātrumam
npm test
npm run build
```

`public/map/zemgale.pmtiles` (26 MB) nav repozitorijā, uz servera tā ir `/var/www/saule.protu.lv/shared/`.

## Dati

- Pamatkarte: `pmtiles extract https://build.protomaps.com/<datums>.pmtiles zemgale.pmtiles --bbox=22.75,56.05,24.35,56.85 --maxzoom=14`
- `node data-build/stops.mjs zemgale.pmtiles places.json 2026-12-20 2027-12-31` uztaisa `stops.json` (katrai dienai: lauks vai mežs un tuvākais publiskais ceļš), `rings.json` un `places.json`. **Jāpalaiž no jauna līdz 2027. gada decembrim**, citādi kartītēs pazūd ceļš un poga «Braukt turp».
- `places.json` ievade: Overpass `node(56.0,22.6,56.9,24.5)[place~"^(city|town|village|hamlet)$"];out;`

Izvietošana: `server-setup\deploy-saule.ps1`, serveri sagatavo `setup-saule.sh`.
