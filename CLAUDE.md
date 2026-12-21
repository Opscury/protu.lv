# protu.lv: notes for Claude

## Web animation stack (check FIRST for any visual or animation work)

- Light, glow, rays, grain, shader backgrounds: copy a React Bits component's source into the repo (e.g. Backgrounds/LightRays) and run it on `ogl`. Never fake light with blurred CSS shapes (tried on the hero 3 Nov 2026, reverted).
- UI motion (carousel, hovers, transitions): `motion`.
- Scroll-driven storytelling: GSAP plus its official agent skills. Not installed; add only when needed, and never use it for the same job as Motion.
- No three.js.
- Design and taste: Impeccable plus the frontend-design plugin.
- New effects get a dev-only tuning panel with live sliders so Valdis can dial them in; then the values get hardcoded.
- Every effect loads after the page, pauses off-screen, caps resolution on phones, and has a static fallback for reduced motion and no WebGL.

## Machine quirk

NODE_ENV=production is set in the Windows user environment, so `npm install` skips devDependencies and the build fails with "tsc not recognized". Use `npm i --include=dev`.

## Prerender and hydration

- Home, Pakalpojumi, the service pages, the blog and the portfolio keyword pages (`src/content/lapas/*.md`, e.g. /portfolio-fotografam/) are prerendered in Latvian (`scripts/prerender.mjs`). `src/main.tsx` hydrates them, so their first client render must match that HTML exactly: no localStorage, matchMedia, Date or language reads during render, and no image swaps. Read client-only values in effects. (BuilderIntro's `currentOrientation` initializer is safe only because LightRays mounts after load.)
- App renders Latvian while hydrating and switches to the visitor's language in an effect (`src/hydration.ts`), so only text nodes change.
- `index.html`'s head script adds `lang-swap` on Home only (hides the Latvian text for visitors who will see English; Home's main content is an image, so this costs nothing, while on text-led pages it would delay their LCP) and `spa-fallback` (hides the prerendered Home when nginx serves it for another path, e.g. /darbi/silva). App's language effect clears both; a failsafe clears them if one of the app's own /assets/ scripts fails to load (or after 10s). Those classes only hide things: `main.tsx` decides hydrate vs. fresh render by comparing `<head data-path>` with the address, never from the class.
- A hydration error shows as React #418 in the console; check LV and EN on /, /pakalpojumi/ and /darbi/silva after changes to those pages.

## SEO (5 Dec 2026)

- Case studies (/darbi/silva/, /darbi/anda/) are not prerendered (they read matchMedia in render) but get a head-only HTML file with their own title, canonical and og:*, so link previews and crawlers never see the Home head. Their URLs end in a slash.
- Unknown paths render `NotFound` with `noindex` (nginx still answers 200 with index.html; a real 404 status needs an nginx rule).
- protu.lv home carries the WebSite (`https://protu.lv/#website`) and Organization (`https://protu.lv/#org`) JSON-LD that the konkursi pages (protu-admin `konkursi/seo.py`) point to. Keep the ids in step.
- A new keyword page = one .md file in `src/content/lapas/` (fields documented in `src/data/landing.ts`); it is prerendered and added to the sitemap automatically.

## karte/ (karte.protu.lv, 22 Dec 2026)

- Own package: tourist route planner demo, embedded on `/interaktivas-kartes/`. Static files, no API keys, no outside services. Data rebuild and deploy: `karte/README.md`.
- The 62 MB base map (`latgale.pmtiles`) is not in git; on the server it lives outside the releases.
- Prices for maps are only in `src/data/maps.ts` (the text on `og-kartes.png` comes from `scripts/make-og.py`).

## debesis/ (debesis.protu.lv, Dec 2026)

- Own package, no framework: named houses of Latvia as a star map you write sentences with. Data rebuild and rules: `debesis/README.md`. Static files, nothing outside.

## saule/ (saule.protu.lv, 22 Dec 2026)

- Own package: true-scale solar system over Zemgale with the burned mill in Vilce as the Sun. Static, no keys, unlisted (noindex). One choice in `saule/src/sky.ts` (Earth on the Vilce hillfort on 24 June) sets scale and rotation; never tune planet spots by hand.
- `saule/public/data/stops.json` covers up to 31 Dec 2027; rebuild before then (`saule/README.md`). The 26 MB base map is not in git.
