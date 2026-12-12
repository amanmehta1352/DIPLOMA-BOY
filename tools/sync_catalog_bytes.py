#!/usr/bin/env python3
"""Single source of truth for book sizes: write each book file's real size into
library/railway-maths/catalog.json ("bytes"). The shelf reads it from there
(the old hand-kept SIZES table in book-shelf.js had drifted on 71 of 72 books).
Run after any book HTML changes. tests/app.test.js fails if a size is stale."""
import json
from pathlib import Path

LIBRARY = Path(__file__).resolve().parent.parent / "library" / "railway-maths"


def sync() -> bool:
    path = LIBRARY / "catalog.json"
    catalog = json.loads(path.read_text(encoding="utf-8"))
    changed = False
    for entry in catalog:
        size = (LIBRARY / entry["file"]).stat().st_size
        if entry.get("bytes") != size:
            entry["bytes"] = size
            changed = True
    if changed:
        path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return changed


if __name__ == "__main__":
    print("catalog bytes updated" if sync() else "catalog bytes already correct")
