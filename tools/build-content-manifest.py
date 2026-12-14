#!/usr/bin/env python3
"""Build the content manifest used by the offline Android app."""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "wiki-site"
OUT = SITE / "assets" / "content-manifest.json"
EXCLUDE = {"assets/app-version.json", "assets/content-manifest.json"}


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> int:
    index = SITE / "index.html"
    if not index.exists():
        print("missing wiki-site/index.html", file=sys.stderr)
        return 1

    text = index.read_text(encoding="utf-8")
    version = re.search(r"version:\s*'([^']+)'", text)
    content_version = version.group(1) if version else "unknown"

    files = []
    candidates = [("index.html", index)]
    assets = SITE / "assets"
    for path in sorted(assets.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(SITE).as_posix()
        if rel in EXCLUDE:
            continue
        candidates.append((rel, path))

    for rel, path in candidates:
        files.append({
            "path": rel,
            "size": path.stat().st_size,
            "sha256": sha256(path),
        })

    data = {
        "contentVersion": content_version,
        "baseUrl": "https://EC-sschara.github.io/grey-realm-wiki/",
        "files": files,
    }
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    total = sum(f["size"] for f in files)
    print(f"wrote {OUT} files={len(files)} total={total/1024/1024:.1f}MB version={content_version}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
