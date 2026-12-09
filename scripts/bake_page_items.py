"""Bake document records into the per-page JSON files used by the library."""
from __future__ import annotations

import json
from pathlib import Path


def bake(root: Path, sizes: dict[str, int]) -> int:
    """Attach verified byte sizes to document shards and rebuild each page's items."""
    if any(isinstance(size, bool) or not isinstance(size, int) or size < 0 for size in sizes.values()):
        raise ValueError("Document sizes must be non-negative integers")

    documents: dict[str, dict] = {}
    updated = 0
    for shard in sorted((root / "documents").glob("*.json")):
        records = json.loads(shard.read_text())
        changed = False
        for document_id, record in records.items():
            size = sizes.get(record.get("pdfUrl"))
            if size is not None:
                record["sizeBytes"] = size
                documents[document_id] = record
                updated += 1
                changed = True
            else:
                documents[document_id] = record
        if changed:
            shard.write_text(json.dumps(records, indent=2) + "\n")

    for kind in ("legacy", "resources", "repositories"):
        for page in sorted((root / "pages" / kind).glob("*.json")):
            page_data = json.loads(page.read_text())
            items = [documents[document_id] for document_id in page_data.get("documentIds", []) if document_id in documents]
            target = root / "page-items" / kind / page.name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(json.dumps(items, indent=2) + "\n")
    return updated


if __name__ == "__main__":
    raise SystemExit("Use bake(root, sizes) from the catalog maintenance workflow.")
