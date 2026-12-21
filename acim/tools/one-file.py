"""Packs site/ into one HTML file for a private preview: python tools/one-file.py out.html"""
import base64, glob, json, os, re, sys

S = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")
rd = lambda f: open(os.path.join(S, f), encoding="utf-8").read()
b64 = lambda f: base64.b64encode(open(os.path.join(S, f), "rb").read()).decode()
css = re.sub(r"url\((fonts/[^)]+)\)", lambda m: f"url(data:font/woff2;base64,{b64(m[1])})", rd("style.css"))
files = {f"zale/{os.path.basename(p)}": b64(f"zale/{os.path.basename(p)}") for p in glob.glob(os.path.join(S, "zale", "*"))}
js = "\n".join(re.sub(r"^export ", "", re.sub(r"^import .*$", "", rd(f), flags=re.M), flags=re.M) for f in ("graudi.js", "parvert.js", "app.js"))
js = js.replace("import('./panelis.js')", "Promise.reject()")
shim = f"const FILES={json.dumps(files)};const fetch=async(u)=>new Response(Uint8Array.from(atob(FILES[u]),c=>c.charCodeAt(0)));\n"
h = rd("index.html").replace('<link rel="stylesheet" href="style.css">', f"<style>{css}</style>")
h = re.sub(r'<meta property="og:[^>]+>\n', "", h)
h = h.replace('<script type="module" src="app.js"></script>', "<script type=\"module\">" + shim + js + "</script>")
open(sys.argv[1], "w", encoding="utf-8").write(h)
