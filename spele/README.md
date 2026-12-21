# Muzeju spēles (spele.protu.lv)

Viena mape = viena spēle. Tekstus, attēlus, atbildes un mājienus tur `quest.json`, dzinējs visām spēlēm ir viens.

| Kas | Kur |
|---|---|
| Dzinējs (spēle, redaktors, bezsaiste) | `engine/` |
| Spēles | `quests/<slug>/quest.json`, `img/`, `icon.svg`, `og.png` |
| Skaitītājs un «Publicēt» | `server/spele_api.py` |
| Karte no OpenStreetMap datiem | `tools/karte.py` |
| Pārbaudes | `test/play.mjs` (izspēlē paraugu), `test/server.mjs` (publicēšana, skaits, QR kamera) |
| Lapa pircējiem un cenas | `../src/components/MuseumGamePage.tsx`, `../src/data/museumGame.ts` |

## Jauna spēle

1. Nokopē `quests/jelgava` uz `quests/<slug>`. Nomaini krāsas `theme`, galveno varoni `hero` un vārdu `word`: vārda burti sadalās pa uzdevumiem, tāpēc burtu un uzdevumu skaitam jāsakrīt (redaktors brīdina).
2. Izdzēs lauku `sample`. Tad «Publicēt» prasa paroli.
3. Uzdevumus un tekstus ērtāk rakstīt redaktorā: `python3 spele/test/serve.py`, `http://localhost:8090/<slug>/redaktors.html`, tad «Lejupielādēt» un ieliec failu mapē.
4. `node spele/build.mjs`. Ja trūkst attēla vai atkārtojas id, būve apstājas.
5. Deploy no datora: `server-setup\deploy-spele.ps1`. Uz servera izveido paroli: `sudo -u spele SPELE_ROOT=/srv/spele python3 /srv/spele/current/spele_api.py key <slug>`. Parole parādās vienu reizi.

Uzdevumu veidi: `pick` (izvēlies attēlu), `answer` (atrodi un atbildi), `code` (QR vai kods), `compare` (toreiz un tagad), `map` (vieta kartē).

## Muzeja labojumi

Redaktora «Publicēt» raksta `/srv/spele/live/<slug>/`, un nginx to rāda pirms repo versijas. Repo versija pēc tam vairs neparādās, tāpēc pirms darba pie nodotas spēles paņem `quest.json` no servera. Vecās 30 versijas stāv `/srv/spele/private/<slug>/versions/`.

Skaits: `curl -H "X-Key: <parole>" https://spele.protu.lv/api/<slug>/stats`. Glabājas tikai sākto un pabeigto spēļu skaits pa dienām.

## Licences

jsQR: Apache-2.0. qrcode-generator: MIT. Fonti Grenze Gotisch un Atkinson Hyperlegible Next: OFL. Fotogrāfiju autori ir katras spēles `credits`.
