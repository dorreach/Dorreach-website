"""GST calculation, sequential FY invoice numbering, PDF download, ownership & CSV export tests."""

from decimal import Decimal

import httpx
from pymongo.asynchronous.database import AsyncDatabase

from app.core.security import hash_password
from app.modules.users.models import UserRole
from app.modules.users.service import UsersService
from app.shared.csv_export import sanitize_csv_cell
from app.shared.gst_calculator import calculate_order_totals

API = "/api/v1"


def test_gst_math_intra_state_inclusive_and_exclusive():
    # Intra-state Telangana -> Telangana: split into CGST + SGST equally
    lines_incl = [
        {"sku": "H1", "hsn_code": "0409", "gst_rate": 5.0, "gst_inclusive": True, "unit_price": 420.0, "quantity": 1},
    ]
    res_incl = calculate_order_totals(
        lines=lines_incl,
        seller_state="Telangana",
        seller_state_code="36",
        buyer_state="Telangana",
        shipping_charge=118.0,
        shipping_gst_rate=18.0,
    )
    gb = res_incl["gst_breakdown"]
    assert gb["supply_type"] == "INTRA_STATE"
    # 420 inclusive of 5% -> taxable 400, GST 20 (CGST 10 + SGST 10)
    assert res_incl["lines"][0]["taxable_value"] == 400.0
    assert res_incl["lines"][0]["cgst_amount"] == 10.0
    assert res_incl["lines"][0]["sgst_amount"] == 10.0
    assert res_incl["lines"][0]["igst_amount"] == 0.0
    # Shipping 118 inclusive of 18% -> taxable 100, GST 18 (CGST 9 + SGST 9)
    assert gb["shipping_gst"] == 18.0
    assert gb["total_cgst"] == 19.0
    assert gb["total_sgst"] == 19.0
    assert gb["total_igst"] == 0.0
    assert gb["total_gst"] == 38.0
    assert gb["total_taxable_value"] == 500.0
    assert res_incl["total"] == 538.0

    # Exclusive item adds GST on top
    lines_excl = [
        {"sku": "G1", "hsn_code": "0405", "gst_rate": 12.0, "gst_inclusive": False, "unit_price": 1000.0, "quantity": 1},
    ]
    res_excl = calculate_order_totals(
        lines=lines_excl,
        seller_state="Telangana",
        seller_state_code="36",
        buyer_state="Telangana",
        shipping_charge=0.0,
        shipping_gst_rate=18.0,
    )
    assert res_excl["lines"][0]["taxable_value"] == 1000.0
    assert res_excl["lines"][0]["cgst_amount"] == 60.0
    assert res_excl["lines"][0]["sgst_amount"] == 60.0
    assert res_excl["total"] == 1120.0


def test_gst_math_inter_state_mixed_hsn():
    # Telangana -> Maharashtra (inter-state): IGST only, mixed 5% and 12% HSN buckets
    res = calculate_order_totals(
        lines=[
            {"sku": "H1", "hsn_code": "0409", "gst_rate": 5.0, "gst_inclusive": True, "unit_price": 210.0, "quantity": 1},
            {"sku": "G1", "hsn_code": "0405", "gst_rate": 12.0, "gst_inclusive": True, "unit_price": 1120.0, "quantity": 1},
        ],
        seller_state="Telangana",
        seller_state_code="36",
        buyer_state="Maharashtra",
        shipping_charge=0.0,
        shipping_gst_rate=18.0,
    )
    gb = res["gst_breakdown"]
    assert gb["supply_type"] == "INTER_STATE"
    assert gb["seller_state_code"] == "36"
    assert gb["place_of_supply_code"] == "27"
    assert gb["total_cgst"] == 0.0
    assert gb["total_sgst"] == 0.0
    assert Decimal(str(gb["total_igst"])) == Decimal("130.0")
    assert len(gb["hsn_summary"]) == 2
    by_hsn = {row["hsn_code"]: row for row in gb["hsn_summary"]}
    assert by_hsn["0409"]["igst_amount"] == 10.0
    assert by_hsn["0405"]["igst_amount"] == 120.0


def test_csv_formula_sanitization():
    assert sanitize_csv_cell("=CMD|' /C calc'!A0").startswith("'")
    assert sanitize_csv_cell("+1+1").startswith("'")
    assert sanitize_csv_cell("@SUM(A1)").startswith("'")
    assert sanitize_csv_cell("-100").startswith("'")
    assert sanitize_csv_cell("DR-2026-0001") == "DR-2026-0001"


async def test_sequential_invoices_pdf_ownership_and_csv_export(
    client: httpx.AsyncClient,
    test_db: AsyncDatabase,
):
    users = UsersService(test_db)
    await users.create_user(
        name="GST Admin",
        email="gstadmin@example.com",
        phone="9876000011",
        password_hash=await hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
    )
    admin_login = await client.post(
        f"{API}/auth/login",
        json={"identifier": "gstadmin@example.com", "password": "AdminPass123!"},
    )
    admin_h = {"Authorization": f"Bearer {admin_login.json()['data']['access_token']}"}

    # Configure seller GST settings
    gst_patch = await client.patch(
        f"{API}/admin/settings/gst",
        json={
            "enabled": True,
            "seller_gstin": "36ABCDE1234F1Z5",
            "seller_business_name": "DorReach Farms Pvt Ltd",
            "seller_state": "Telangana",
            "invoice_prefix": "DR",
            "default_gst_rate": 5,
            "shipping_gst_rate": 18,
            "prices_include_gst_default": True,
        },
        headers=admin_h,
    )
    assert gst_patch.status_code == 200

    cat = await client.post(f"{API}/admin/categories", json={"name": "Honey"}, headers=admin_h)
    prod = await client.post(
        f"{API}/admin/products",
        json={
            "name": "Forest Honey",
            "category_id": cat.json()["data"]["id"],
            "hsn_code": "0409",
            "gst_rate": 5,
            "gst_inclusive": True,
            "variants": [{"sku": "GST-HNY", "pack_size": "500 g", "label": "500 g", "price": 420, "stock": 20}],
        },
        headers=admin_h,
    )
    prod_id = prod.json()["data"]["id"]

    # Two customers: Alice (Telangana -> intra) and Bob (Karnataka -> inter)
    alice_reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Alice", "email": "alice.gst@example.com", "password": "Password123!"},
    )
    bob_reg = await client.post(
        f"{API}/auth/register",
        json={"name": "Bob", "email": "bob.gst@example.com", "password": "Password123!"},
    )
    alice_h = {"Authorization": f"Bearer {alice_reg.json()['data']['access_token']}"}
    bob_h = {"Authorization": f"Bearer {bob_reg.json()['data']['access_token']}"}

    a_addr = (
        await client.post(
            f"{API}/users/me/addresses",
            json={
                "label": "Home",
                "recipient_name": "Alice",
                "phone": "9876543210",
                "line1": "Plot 12, Madhapur",
                "city": "Hyderabad",
                "district": "Rangareddy",
                "state": "Telangana",
                "pincode": "500081",
            },
            headers=alice_h,
        )
    ).json()["data"]["id"]

    b_addr = (
        await client.post(
            f"{API}/users/me/addresses",
            json={
                "label": "Office",
                "recipient_name": "Bob",
                "phone": "9876543211",
                "line1": "MG Road",
                "city": "Bengaluru",
                "state": "Karnataka",
                "pincode": "560001",
            },
            headers=bob_h,
        )
    ).json()["data"]["id"]

    # Alice order (intra-state)
    await client.post(f"{API}/cart/items", json={"product_id": prod_id, "sku": "GST-HNY", "quantity": 1}, headers=alice_h)
    o1 = (
        await client.post(
            f"{API}/orders",
            json={"address_id": a_addr, "payment_method": "COD"},
            headers={**alice_h, "Idempotency-Key": "gst-idem-order-0001"},
        )
    ).json()["data"]
    assert o1["gst_breakdown"]["supply_type"] == "INTRA_STATE"
    assert o1["gst_breakdown"]["total_cgst"] == 10.0
    assert o1["gst_breakdown"]["total_sgst"] == 10.0

    # Bob order (inter-state)
    await client.post(f"{API}/cart/items", json={"product_id": prod_id, "sku": "GST-HNY", "quantity": 2}, headers=bob_h)
    o2 = (
        await client.post(
            f"{API}/orders",
            json={"address_id": b_addr, "payment_method": "COD"},
            headers={**bob_h, "Idempotency-Key": "gst-idem-order-0002"},
        )
    ).json()["data"]
    assert o2["gst_breakdown"]["supply_type"] == "INTER_STATE"
    assert o2["gst_breakdown"]["total_igst"] == 40.0

    # PDF downloads yield sequential invoice numbers starting with %PDF-
    pdf1 = await client.get(f"{API}/orders/{o1['order_number']}/invoice", headers=alice_h)
    assert pdf1.status_code == 200
    assert pdf1.headers["content-type"] == "application/pdf"
    assert pdf1.content.startswith(b"%PDF-")

    pdf2 = await client.get(f"{API}/orders/{o2['order_number']}/invoice", headers=bob_h)
    assert pdf2.status_code == 200
    assert pdf2.content.startswith(b"%PDF-")

    # Sequential numbering check on orders after invoice issuance
    o1_refreshed = (await client.get(f"{API}/admin/orders/{o1['order_number']}", headers=admin_h)).json()["data"]
    o2_refreshed = (await client.get(f"{API}/admin/orders/{o2['order_number']}", headers=admin_h)).json()["data"]
    assert o1_refreshed["invoice_number"].endswith("/0001")
    assert o2_refreshed["invoice_number"].endswith("/0002")

    # Bob cannot download Alice's invoice
    assert (await client.get(f"{API}/orders/{o1['order_number']}/invoice", headers=bob_h)).status_code == 404
    # Admin can download Alice's invoice
    assert (await client.get(f"{API}/admin/orders/{o1['order_number']}/invoice", headers=admin_h)).status_code == 200

    # Admin RBAC on CSV export & invoice
    assert (await client.get(f"{API}/admin/orders/export")).status_code == 401
    assert (await client.get(f"{API}/admin/orders/export", headers=alice_h)).status_code == 403
    csv_res = await client.get(f"{API}/admin/orders/export", headers=admin_h)
    assert csv_res.status_code == 200
    assert csv_res.content.startswith(b"\xef\xbb\xbf")  # UTF-8 BOM
    text = csv_res.content.decode("utf-8-sig")
    assert o1["order_number"] in text
    assert o2["order_number"] in text
