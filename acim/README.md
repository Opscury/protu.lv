# acim: «Tikai acīm», an exhibition that doesn't stay in the picture

Seven public domain Latvian works, visible only while the grain moves. One frame (screenshot, paused video, scraped file) is random noise. No build step: `site/` is the website.

- `site/graudi.js`: the grain engine (WebGL2). `site/parvert.js`: the same conversion in the browser for the visitor's own picture.
- `tools/build-works.py`: painting to two noise files per size; each alone is uniform noise. `python tools/build-works.py tools/works.json <folder with originals>` (needs numpy, pillow). Originals are not in the repo; sources are in `site/app.js`.
- Tuning sliders: add `?panelis` to the address.
- Never call it protection or "AI can't see it": two consecutive frames give the shape away. The page says so.
- Flicker: nothing moves until the visitor presses the button. Keep it that way.
- Not live yet, `noindex` is on. Planned address: acim.protu.lv.
