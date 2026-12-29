"""Idempotent seed script for DorReach Live Catalog (DR-LC-101 .. DR-LC-107).

Reads client/src/data/liveCatalog.ts via TypeScript AST so all 7 listings and all
6-language translations are imported verbatim, copies referenced image assets to
server/uploads/catalog/, and inserts any missing listing_code into MongoDB.
Running this script twice creates zero duplicates.

Usage (from server/):
    python scripts/seed_live_catalog.py
"""

import asyncio
import json
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

from pymongo import AsyncMongoClient

SERVER_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = SERVER_ROOT.parent
sys.path.insert(0, str(SERVER_ROOT))

from app.core.config import get_settings  # noqa: E402
from app.core.database import ensure_indexes  # noqa: E402

CLIENT_SRC = REPO_ROOT / "client" / "src"
LIVE_CATALOG_TS = CLIENT_SRC / "data" / "liveCatalog.ts"
TS_MODULE = REPO_ROOT / "client" / "node_modules" / "typescript"


def _extract_listings_from_ts() -> tuple[dict[str, str], list[dict]]:
    """Use the project's TypeScript compiler API to extract imports and LIVE_PRODUCE_LISTINGS."""
    node_code = r"""
const fs = require('fs');
const path = require('path');
const ts = require(process.argv[1]);
const filePath = process.argv[2];
const code = fs.readFileSync(filePath, 'utf8');
const sf = ts.createSourceFile(filePath, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

const imports = {};
for (const stmt of sf.statements) {
  if (ts.isImportDeclaration(stmt) && stmt.importClause && stmt.importClause.name) {
    imports[stmt.importClause.name.text] = stmt.moduleSpecifier.text;
  }
}

function evalNode(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (ts.isIdentifier(node)) return '__IMPORT__:' + node.text;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(evalNode);
  if (ts.isObjectLiteralExpression(node)) {
    const obj = {};
    for (const p of node.properties) {
      if (ts.isPropertyAssignment(p)) {
        const key = p.name.text || p.name.getText(sf).replace(/['"]/g, '');
        obj[key] = evalNode(p.initializer);
      }
    }
    return obj;
  }
  return null;
}

let listings = [];
for (const stmt of sf.statements) {
  if (ts.isVariableStatement(stmt)) {
    for (const decl of stmt.declarationList.declarations) {
      if (decl.name.text === 'LIVE_PRODUCE_LISTINGS' && decl.initializer) {
        listings = evalNode(decl.initializer);
      }
    }
  }
}
console.log(JSON.stringify({ imports, listings }));
"""
    res = subprocess.run(
        ["node", "-e", node_code, str(TS_MODULE), str(LIVE_CATALOG_TS)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    parsed = json.loads(res.stdout)
    return parsed["imports"], parsed["listings"]


def _copy_asset(import_rel: str, dest_dir: Path) -> str:
    src = (LIVE_CATALOG_TS.parent / import_rel).resolve()
    if not src.is_file():
        raise FileNotFoundError(f"Asset not found: {src}")
    safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "-", src.name).lower()
    dest = dest_dir / safe_name
    if not dest.exists():
        shutil.copy2(src, dest)
    return f"/uploads/catalog/{safe_name}"


async def seed() -> None:
    settings = get_settings()
    imports, listings = _extract_listings_from_ts()
    dest_dir = settings.uploads_path / "catalog"
    dest_dir.mkdir(parents=True, exist_ok=True)

    client = AsyncMongoClient(settings.mongodb_uri, tz_aware=True, serverSelectionTimeoutMS=5000)
    db = client[settings.mongodb_db_name]
    try:
        await ensure_indexes(db)
        inserted = 0
        skipped = 0
        now = datetime.now(timezone.utc)
        max_code_num = 107

        for raw in listings:
            code = raw["listingCode"].upper()
            m = re.search(r"(\d+)$", code)
            if m:
                max_code_num = max(max_code_num, int(m.group(1)))

            existing = await db.live_catalog.find_one({"listing_code": code})
            if existing:
                skipped += 1
                continue

            photos = []
            for p in raw["photos"]:
                token = str(p["url"])
                if token.startswith("__IMPORT__:"):
                    ident = token.split(":", 1)[1]
                    rel_path = imports[ident]
                    public_url = _copy_asset(rel_path, dest_dir)
                else:
                    public_url = token
                photos.append(
                    {
                        "url": public_url,
                        "caption": p.get("caption", ""),
                        "verification_note": p.get("verificationNote", ""),
                    }
                )

            translations = {}
            for lang_code, block in raw["translations"].items():
                translations[lang_code] = {
                    "title": block["title"],
                    "variety_label": block.get("varietyLabel", ""),
                    "summary": block["summary"],
                    "quality_note": block.get("qualityNote", ""),
                    "processing_note": block.get("processingNote", ""),
                }

            doc = {
                "listing_code": code,
                "source_produce_listing_id": None,
                "active": True,
                "availability": raw["availability"],
                "readiness_status": raw["readinessStatus"],
                "supplier_type": raw["supplierType"],
                "crop_category": raw["cropCategory"],
                "crop_name": raw["cropName"],
                "variety": raw["variety"],
                "business_use": raw["businessUse"],
                "quality_processing": raw["qualityProcessing"],
                "moisture_percent": raw["moisturePercent"],
                "broken_or_kernel_count": raw["brokenOrKernelCount"],
                "bag_size": raw["bagSize"],
                "total_quantity": raw["totalQuantity"],
                "moq": raw["moq"],
                "village": raw["village"],
                "mandal": raw["mandal"],
                "district": raw["district"],
                "state": raw["state"],
                "harvest_window": raw["harvestWindow"],
                "photos": photos,
                "translations": translations,
                "created_at": now,
                "updated_at": now,
                "created_by": "seed",
                "updated_by": "seed",
            }
            await db.live_catalog.insert_one(doc)
            inserted += 1

        await db.settings.update_one(
            {"_id": "catalog_seq"},
            {"$max": {"seq": max_code_num}},
            upsert=True,
        )
        total = await db.live_catalog.count_documents({})
        print(f"Live Catalog seed complete: inserted={inserted}, skipped={skipped}, total={total}")
    finally:
        await client.close()


if __name__ == "__main__":
    asyncio.run(seed())
