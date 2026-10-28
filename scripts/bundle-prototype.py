#!/usr/bin/env python3
"""Create the standalone, single-file prototype from demo-v2.html and assets/."""
from __future__ import annotations

import base64
import mimetypes
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "demo-v2.html"
OUTPUT = ROOT / "exports" / "kichbansat-prototype.html"
ASSETS = ROOT / "assets"


def data_uri(path: Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


def resolve_asset(url: str) -> Path:
    return ROOT / url.split("?", 1)[0]


html = SOURCE.read_text(encoding="utf-8")
asset_map: dict[str, str] = {}

# Inline local stylesheets in their original cascade order.
def inline_css(match: re.Match[str]) -> str:
    url = match.group(1)
    path = resolve_asset(url)
    if not path.is_file():
        raise FileNotFoundError(path)
    asset_name = url.split("?", 1)[0]
    return f'<style data-src="{asset_name}">\n{path.read_text(encoding="utf-8")}\n</style>'

html = re.sub(
    r'<link\s+rel="stylesheet"\s+href="(assets/[^" ]+)"\s*/?>',
    inline_css,
    html,
)

# Keep the local imagery available to page scripts and the site editor's media picker.
for path in sorted(ASSETS.rglob("*")):
    if path.is_file() and path.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        key = path.relative_to(ROOT).as_posix()
        asset_map[key] = data_uri(path)

# Repoint dynamically constructed cover paths through the embedded asset table.
html = html.replace("`assets/covers/${k}.jpg`", "__asset(`assets/covers/${k}.jpg`)")
html = html.replace("'assets/covers/'+(n.id===", "__asset('assets/covers/'+(n.id===")
html = html.replace("?'thuocduoc':'timnguoi')+'.jpg'", "?'thuocduoc':'timnguoi')+'.jpg')")
html = html.replace("'assets/covers/group.jpg'", "__asset('assets/covers/group.jpg')")

# Resolve literal references inside JavaScript, including CMS media choices and share images.
for key in sorted(asset_map, key=len, reverse=True):
    html = html.replace(f"'{key}'", f"__asset('{key}')")
    html = html.replace(f'"{key}"', f'__asset("{key}")')

# Inline images in markup and provide a path-to-data helper for script-generated images.
for key, uri in asset_map.items():
    html = html.replace(f'src="{key}"', f'src="{uri}"')

helper = "<script>window.__A=" + repr(asset_map).replace("'", '"') + ";function __asset(p){return window.__A[p]||p}</script>"
html = html.replace("<meta charset=", helper + "\n<meta charset=", 1)

# Inline local scripts, preserving order and module semantics.
def inline_script(match: re.Match[str]) -> str:
    attrs, url = match.group(1), match.group(2)
    path = resolve_asset(url)
    if not path.is_file():
        raise FileNotFoundError(path)
    source = path.read_text(encoding="utf-8")
    if path.name == "signature-layout.js":
        pretext = (ASSETS / "pretext.js").read_text(encoding="utf-8")
        encoded = base64.b64encode(pretext.encode("utf-8")).decode("ascii")
        source = source.replace("'./pretext.js'", f"'data:text/javascript;base64,{encoded}'")
    for key in sorted(asset_map, key=len, reverse=True):
        source = source.replace(f"'{key}'", f"__asset('{key}')")
        source = source.replace(f'"{key}"', f'__asset("{key}")')
    source = source.replace("`assets/covers/${k}.jpg`", "__asset(`assets/covers/${k}.jpg`)")
    source = source.replace("'assets/covers/'+(n.id===", "__asset('assets/covers/'+(n.id===")
    source = source.replace("?'thuocduoc':'timnguoi')+'.jpg'", "?'thuocduoc':'timnguoi')+'.jpg')")
    return f'<script{attrs} data-src="{url.split("?", 1)[0]}">\n{source}\n</script>'

html = re.sub(
    r'<script([^>]*?)\s+src="(assets/[^" ]+)"\s*>(?:\s*</script>)',
    inline_script,
    html,
)
html = html.replace(
    "<html lang=\"vi\">",
    '<html lang="vi">\n<!-- Standalone prototype bundled from demo-v2.html. -->',
    1,
)
OUTPUT.write_text(html, encoding="utf-8")
print(f"Bundled {SOURCE.name} -> {OUTPUT.relative_to(ROOT)} ({OUTPUT.stat().st_size:,} bytes)")
