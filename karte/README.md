# karte.protu.lv: tūrisma maršrutu plānotājs (demonstrācija)

Karte ar 60 vietām Preiļu, Līvānu un Augšdaugavas novadā: filtri, kopas, objekta kartīte, maršruts ar 2–15 pieturām, secības optimizēšana, ceļa līnija ar km un laiku, saite, Google Maps, druka, LV un EN. Nav oficiāla tūrisma vietne.

Darbojas bez servera koda, bez API atslēgām un bez trešo pušu servisiem: statiski faili un nginx.

## Palaist

```
npm i --include=dev
npm run dev
npm test
npm run build
```

Pamatkarte `public/map/latgale.pmtiles` (62 MB) nav repozitorijā. Bez tās strādā viss pārējais. Uz servera tā stāv ārpus relīzēm: `/var/www/karte.protu.lv/shared/latgale.pmtiles`.

## Adreses parametri

`?novads=livani` · `kategorija=daba,muzeji` · `marsruts=<id>,<id>` · `veids=velo|kajam` · `aplis=1` · `lang=en`

Iegulšana: `<iframe src="https://karte.protu.lv/?novads=livani" title="Maršrutu plānotājs" loading="lazy" allow="clipboard-write; geolocation" style="width:100%;height:700px;border:0"></iframe>`

## Datu atjaunošana

Vajag Python ar `osmium shapely pyvalhalla` un `latvia-latest.osm.pbf` no Geofabrik. Mapē `data-build/`:

```
python extract.py latvia-latest.osm.pbf poi.json          # vietas trijos novados
python build.py poi.json photos.json ../public/data       # places.py + OSM + foto = objects.json
python roads.py latvia-latest.osm.pbf roads.osm.pbf       # tikai ceļi
valhalla_build_config --mjolnir-tile-dir "$PWD/vt" > val.json
valhalla_build_tiles -c val.json roads.osm.pbf
python routes.py val.json ../public/data > routes.log     # matrix.json un lines/
```

- Jauna vieta: ieraksts failā `places.py`, tad `build.py` un `routes.py`. Ja mainās tikai teksti vai foto, pietiek ar `build.py`.
- Foto: `photos.json` ar autoru, licenci un avota lapu (Wikimedia Commons), attēli mapē `public/data/img/`.
- Pamatkarte: `pmtiles extract https://build.protomaps.com/<datums>.pmtiles latgale.pmtiles --bbox=25.2,55.45,27.9,56.75 --maxzoom=14`

## Licences

Dati un ceļi: © OpenStreetMap līdzautori, ODbL. Pamatkarte: Protomaps. Fotoattēli: katram savs autors un licence, redzami vietas kartītē. Burti kartē: Noto Sans, OFL.
