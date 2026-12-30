#!/usr/bin/env python3
"""Bundle index.html + src/* into a single offline-ready HTML file."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
INDEX = ROOT / "index.html"
DIST_DIR = ROOT / "dist"
OUT = DIST_DIR / "atm-simulator-standalone.html"

html = INDEX.read_text(encoding="utf-8")

css = (ROOT / "src" / "styles.css").read_text(encoding="utf-8")
config_js = (ROOT / "src" / "config.js").read_text(encoding="utf-8")
ill_js = (ROOT / "src" / "illustrations.js").read_text(encoding="utf-8")
app_js = (ROOT / "src" / "app.js").read_text(encoding="utf-8")

html = re.sub(
    r'<link\s+rel="stylesheet"\s+href="src/styles\.css"\s*/?>',
    lambda _: f"<style>\n{css}\n</style>",
    html,
)

for fname, content in [
    ("src/config.js", config_js),
    ("src/illustrations.js", ill_js),
    ("src/app.js", app_js),
]:
    pattern = rf'<script\s+src="{re.escape(fname)}"></script>'
    html = re.sub(pattern, lambda _, c=content: f"<script>\n{c}\n</script>", html)

# Verify no external src/ references remain
if 'src="src/' in html or 'href="src/' in html:
    raise RuntimeError("Unresolved src/ asset reference remained in bundled HTML!")

DIST_DIR.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding="utf-8")
print(f"Built standalone bundle: {OUT} ({OUT.stat().st_size:,} bytes)")
