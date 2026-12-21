# debesis.protu.lv: Māju debesis

173 191 Latvijas māja ar vārdu kā zvaigzne. Uzraksti teikumu, un katram vārdam atrod māju ar tādu (vai līdzīgāko) nosaukumu tā, lai ceļš no pirmās līdz pēdējai būtu īsākais. Viens vārds izgaismo visas mājas ar šo nosaukumu, `-ēni` vai `Vec-` visas ar tādu galotni vai sākumu. «Nodzisušās» rāda no adrešu reģistra dzēstos māju vārdus.

Statiski faili, bez servera koda un bez ārējiem servisiem.

```
npm i --include=dev
npm run dev      # /?panelis = slīdņi zvaigžņu izskatam, vērtības pēc tam ieraksta src/gl.ts `knobs`
npm test
npm run build
```

- `src/vardi.ts`: vārdu saskaņošana un īsākais ceļš (bez DOM, ar testiem)
- `src/gl.ts`: zvaigznes (WebGL bez bibliotēkām), `src/karte.ts`: līnijas, uzraksti un saglabājamais attēls
- Saite: `#t=<teikums>&v=<izvēlēto variantu numuri>`

## Dati

Valsts zemes dienests, CC BY 4.0: `varis-atvertie-dati` (adrešu reģistrs) un `dzesto-adresu-koordinatas`, lejupielādēti 21.12.2026. Atjaunot: `python data-build/pull.py` mapē ar CSV failiem, tad `python data-build/build_data.py <mape> public/dati`.

Atstāti tikai nosaukumi bez cipariem un tehniskām būvēm (`TECH` un `plain` failā build_data.py). Vieta noapaļota līdz 300 m, par iedzīvotājiem nekādu datu nav. Pēc datu maiņas jāizlabo skaitļi un datums `index.html`.

Burti: Grenze un Grenze Gotisch (OFL).
