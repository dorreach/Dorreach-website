"""Idempotent seed script for DorReach Blog Posts (all 7 existing articles).

Reads client/src/data/blog.ts via TypeScript AST, copies cover images into
server/uploads/blog/, converts sections & keyTakeaways into sanitized HTML,
and inserts any missing slug into MongoDB.
Running this script twice creates zero duplicates.

Usage (from server/):
    python scripts/seed_blog.py
"""

import asyncio
import html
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
from app.shared.html_sanitizer import sanitize_html  # noqa: E402

CLIENT_SRC = REPO_ROOT / "client" / "src"
BLOG_TS = CLIENT_SRC / "data" / "blog.ts"
TS_MODULE = REPO_ROOT / "client" / "node_modules" / "typescript"


def _extract_articles_from_ts() -> tuple[dict[str, str], list[dict]]:
    node_code = r"""
const fs = require('fs');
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

let articles = [];
for (const stmt of sf.statements) {
  if (ts.isVariableStatement(stmt)) {
    for (const decl of stmt.declarationList.declarations) {
      if (decl.name.text === 'BLOG_ARTICLES' && decl.initializer) {
        articles = evalNode(decl.initializer);
      }
    }
  }
}
console.log(JSON.stringify({ imports, articles }));
"""
    res = subprocess.run(
        ["node", "-e", node_code, str(TS_MODULE), str(BLOG_TS)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    parsed = json.loads(res.stdout)
    return parsed["imports"], parsed["articles"]


def _copy_asset(import_rel: str, dest_dir: Path) -> str:
    src = (BLOG_TS.parent / import_rel).resolve()
    if not src.is_file():
        raise FileNotFoundError(f"Asset not found: {src}")
    safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "-", src.name).lower()
    dest = dest_dir / safe_name
    if not dest.exists():
        shutil.copy2(src, dest)
    return f"/uploads/blog/{safe_name}"


def _parse_date(raw: str) -> datetime:
    try:
        return datetime.strptime(raw.strip(), "%d %b %Y").replace(tzinfo=timezone.utc)
    except ValueError:
        return datetime.now(timezone.utc)


def _sections_to_html(sections: list[dict], takeaways: list[str]) -> str:
    parts: list[str] = []
    for sec in sections or []:
        heading = html.escape(str(sec.get("heading", "")).strip())
        if heading:
            parts.append(f"<h2>{heading}</h2>")
        for para in sec.get("paragraphs", []) or []:
            text = html.escape(str(para).strip())
            if text:
                parts.append(f"<p>{text}</p>")
    if takeaways:
        parts.append("<h3>Key Takeaways</h3>")
        items = "".join(f"<li>{html.escape(str(kt).strip())}</li>" for kt in takeaways if kt)
        parts.append(f"<ul>{items}</ul>")
    return sanitize_html("\n".join(parts))


async def seed() -> None:
    settings = get_settings()
    imports, articles = _extract_articles_from_ts()
    dest_dir = settings.uploads_path / "blog"
    dest_dir.mkdir(parents=True, exist_ok=True)

    client = AsyncMongoClient(settings.mongodb_uri, tz_aware=True, serverSelectionTimeoutMS=5000)
    db = client[settings.mongodb_db_name]
    try:
        await ensure_indexes(db)
        inserted = 0
        skipped = 0
        now = datetime.now(timezone.utc)

        for raw in articles:
            slug = raw["slug"].strip().lower()
            existing = await db.blog_posts.find_one({"slug": slug})
            if existing:
                skipped += 1
                continue

            token = str(raw.get("coverImage", ""))
            if token.startswith("__IMPORT__:"):
                ident = token.split(":", 1)[1]
                cover_url = _copy_asset(imports[ident], dest_dir)
            else:
                cover_url = token

            content_html = _sections_to_html(raw.get("sections", []), raw.get("keyTakeaways", []))
            doc = {
                "slug": slug,
                "title": raw["title"].strip(),
                "summary": raw["excerpt"].strip(),
                "content_html": content_html,
                "cover_image": cover_url,
                "category": raw["category"],
                "tags": list(raw.get("tags", [])),
                "author": raw.get("author", "DorReach Editorial Desk"),
                "author_role": raw.get("authorRole", ""),
                "read_time": raw.get("readTime", "4 min read"),
                "featured": bool(raw.get("featured", False)),
                "published_at": _parse_date(raw.get("publishedDate", "")),
                "seo_title": raw["title"].strip(),
                "seo_description": raw["excerpt"].strip()[:300],
                "status": "published",
                "created_at": now,
                "updated_at": now,
                "created_by": "seed",
                "updated_by": "seed",
            }
            await db.blog_posts.insert_one(doc)
            inserted += 1

        total = await db.blog_posts.count_documents({})
        print(f"Blog seed complete: inserted={inserted}, skipped={skipped}, total={total}")
    finally:
        await client.close()


if __name__ == "__main__":
    asyncio.run(seed())
