"""Tests for Blog CMS, draft visibility (404 publicly), HTML sanitization, unique slugs, and role guards."""

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import hash_password
from app.modules.blog.models import BLOG_CATEGORIES
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService

API = "/api/v1"


async def _make_admin_headers(client: httpx.AsyncClient, db: AsyncDatabase) -> dict[str, str]:
    users = UsersService(db)
    await users.create_user(
        name="Blog Admin",
        email="blogadmin@example.com",
        phone="9876500005",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "blogadmin@example.com", "password": "AdminPass123!"},
    )
    return {"Authorization": f"Bearer {login.json()['data']['access_token']}"}


async def _make_customer_headers(client: httpx.AsyncClient) -> dict[str, str]:
    reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Reader", "email": "reader@example.com", "password": "BuyerPass123!"},
    )
    return {"Authorization": f"Bearer {reg.json()['data']['access_token']}"}


def _blog_payload(**overrides):
    payload = {
        "title": "Testing Aged Rice",
        "slug": "testing-aged-rice",
        "summary": "Practical checks for rice moisture and broken percentage.",
        "content_html": (
            "<h2>Moisture Check</h2>"
            "<p>Target below 13%.</p>"
            "<script>alert('xss')</script>"
            "<img src=\"/uploads/blog/test.jpg\" alt=\"rice\" onerror=\"alert(1)\">"
            "<a href=\"javascript:alert(2)\">bad</a>"
            "<a href=\"https://example.com\">good</a>"
        ),
        "cover_image": "/uploads/blog/test.jpg",
        "category": BLOG_CATEGORIES[2],  # Rice & Grains
        "tags": ["Rice", "Moisture"],
        "author": "DorReach Editorial Desk",
        "author_role": "Quality Team",
        "read_time": "3 min read",
        "featured": False,
        "status": "draft",
    }
    payload.update(overrides)
    return payload


async def test_blog_draft_visibility_sanitization_slugs_and_roles(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    admin_h = await _make_admin_headers(client, test_db)
    cust_h = await _make_customer_headers(client)

    # Admin routes guarded
    assert (await client.get(f"{API}/admin/blog")).status_code == 401
    assert (await client.get(f"{API}/admin/blog", headers=cust_h)).status_code == 403
    assert (await client.post(f"{API}/admin/blog", json=_blog_payload(), headers=cust_h)).status_code == 403

    # Create draft with malicious HTML
    res = await client.post(f"{API}/admin/blog", json=_blog_payload(), headers=admin_h)
    assert res.status_code == 201
    post = res.json()["data"]
    post_id = post["id"]

    # HTML sanitizer stripped <script>, onerror, javascript: while keeping safe markup
    html_out = post["content_html"]
    assert "<script" not in html_out.lower()
    assert "onerror" not in html_out.lower()
    assert "javascript:" not in html_out.lower()
    assert 'src="/uploads/blog/test.jpg"' in html_out
    assert 'href="https://example.com"' in html_out
    assert 'rel="noopener noreferrer"' in html_out

    # Duplicate slug rejected
    dup = await client.post(f"{API}/admin/blog", json=_blog_payload(), headers=admin_h)
    assert dup.status_code == 409

    # Draft is NOT visible publicly
    assert (await client.get(f"{API}/blog")).json()["data"] == []
    assert (await client.get(f"{API}/blog/testing-aged-rice")).status_code == 404

    # Publish -> visible publicly + categories endpoint populated
    pub = await client.patch(
        f"{API}/admin/blog/{post_id}",
        json={"status": "published"},
        headers=admin_h,
    )
    assert pub.status_code == 200
    assert pub.json()["data"]["status"] == "published"

    list_pub = await client.get(f"{API}/blog")
    assert len(list_pub.json()["data"]) == 1
    assert (await client.get(f"{API}/blog/testing-aged-rice")).status_code == 200
    cats = (await client.get(f"{API}/blog/categories")).json()["data"]
    assert cats == [{"category": BLOG_CATEGORIES[2], "count": 1}]

    # Unpublish -> hidden publicly again (404)
    unpub = await client.patch(
        f"{API}/admin/blog/{post_id}",
        json={"status": "draft"},
        headers=admin_h,
    )
    assert unpub.status_code == 200
    assert (await client.get(f"{API}/blog/testing-aged-rice")).status_code == 404

    # Delete removes completely
    assert (await client.delete(f"{API}/admin/blog/{post_id}", headers=admin_h)).status_code == 200
    assert (await client.get(f"{API}/admin/blog/{post_id}", headers=admin_h)).status_code == 404
