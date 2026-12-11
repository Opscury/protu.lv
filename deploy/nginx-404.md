# Real 404 status for protu.lv (applied 11 Dec 2026)

Applied on the server on 11 Dec 2026 (backup of the old block: `/root/protu.lv.nginx.bak-20261211`). valdis.protu.lv still has the old fallback.

## Sample sites as real addresses (11 Dec 2026)

`marta-zvirgzde`, `kriss-vitols`, `elina-rudzite` and `toms-apinis.protu.lv` are links in `/srv/sites/` to `/var/www/protu.lv/current/piemeri/<marta|kriss|elina|toms>`, so they follow every protu.lv deploy. `lapas-certs.sh` issued their certificates. The names are reserved in protu-lapas (`accounts/names.py`, `SAMPLE_NAMES`).

## The 404 change

Today nginx answers every unknown address with `index.html` and status 200. React then shows
"Šādas lapas nav" with `noindex`, but search engines still see a 200 ("soft 404").

Since the SEO pass every real page is a file in `dist/` (home, services, blog, portfolio pages,
case-study heads), so nginx no longer needs the SPA fallback. `npm run build` now also writes
`dist/404.html`.

## Change in the protu.lv server block

In `/etc/nginx/sites-available/protu.lv` (the `server_name protu.lv www.protu.lv` block, port 443),
replace the fallback in `location /`:

```nginx
# before (something like)
try_files $uri $uri/ /index.html;

# after
try_files $uri $uri/ =404;
```

and add, inside the same `server { … }` block:

```nginx
error_page 404 /404.html;
location = /404.html { internal; }
```

The konkursi `location ^~ /konkursi/` and `/k/` blocks stay as they are (Django sends its own 404s).

## Check before applying

1. Deploy the new build first (`deploy-protu.ps1`), so `404.html` and the case-study folders exist.
2. Then on the server: `nginx -t && systemctl reload nginx`
3. Should be 200: `/`, `/pakalpojumi/`, `/blog/`, `/portfolio-fotografam/`, `/darbi/silva/`, `/darbi/silva`
   (folder without slash: nginx answers 301 to the slash version, which is the canonical),
   `/?lang=en`, `/piemeri/marta/`, `/sitemap.xml`, `/konkursi/`
4. Should be 404 with the "Šādas lapas nav" page: `/nav-tadas-lapas`, `/blog/nav-tada-raksta/`

Rollback: put the old `try_files` line back and reload.

valdis.protu.lv uses the same build (`dist-valdis` also gets a `404.html`); the same change works
there, its only pages are `/` and `/darbi/vizium/`.
