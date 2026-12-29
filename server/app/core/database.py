import logging
from typing import Any

from pymongo import ASCENDING, DESCENDING, TEXT, AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class DatabaseManager:
    """Manages the official async PyMongo client and active database reference."""

    def __init__(self) -> None:
        self.client: AsyncMongoClient | None = None
        self.db: AsyncDatabase | None = None

    async def connect(self, uri: str | None = None, db_name: str | None = None) -> None:
        settings = get_settings()
        target_uri = uri or settings.mongodb_uri
        target_db = db_name or settings.mongodb_db_name

        self.client = AsyncMongoClient(
            target_uri,
            tz_aware=True,
            serverSelectionTimeoutMS=5000,
        )
        self.db = self.client[target_db]
        await self.client.admin.command("ping")
        logger.info("Connected to MongoDB database '%s'", target_db)
        await ensure_indexes(self.db)

    async def close(self) -> None:
        if self.client is not None:
            await self.client.close()
            logger.info("Closed MongoDB connection")
        self.client = None
        self.db = None

    def get_database(self) -> AsyncDatabase:
        if self.db is None:
            raise RuntimeError("Database is not initialized. Ensure connect() ran on startup.")
        return self.db


db_manager = DatabaseManager()


async def ensure_indexes(db: AsyncDatabase) -> None:
    """Create all unique and query indexes across DorReach collections."""
    # 1. users
    await db.users.create_index(
        [("email", ASCENDING)],
        name="uniq_users_email",
        unique=True,
        partialFilterExpression={"email": {"$type": "string"}},
    )
    await db.users.create_index(
        [("phone", ASCENDING)],
        name="uniq_users_phone",
        unique=True,
        partialFilterExpression={"phone": {"$type": "string"}},
    )
    await db.users.create_index(
        [("role", ASCENDING), ("is_blocked", ASCENDING), ("created_at", DESCENDING)],
        name="idx_users_role_blocked_created",
    )

    # 2. refresh_tokens
    await db.refresh_tokens.create_index(
        [("token_hash", ASCENDING)],
        name="uniq_refresh_token_hash",
        unique=True,
    )
    await db.refresh_tokens.create_index(
        [("user_id", ASCENDING), ("family_id", ASCENDING)],
        name="idx_refresh_user_family",
    )
    await db.refresh_tokens.create_index(
        [("expires_at", ASCENDING)],
        name="ttl_refresh_expires_at",
        expireAfterSeconds=0,
    )

    # 3. addresses
    await db.addresses.create_index(
        [("user_id", ASCENDING), ("is_default", DESCENDING), ("created_at", DESCENDING)],
        name="idx_addresses_user_default_created",
    )

    # 4. categories
    await db.categories.create_index(
        [("slug", ASCENDING)],
        name="uniq_categories_slug",
        unique=True,
    )
    await db.categories.create_index(
        [("active", ASCENDING), ("sort_order", ASCENDING)],
        name="idx_categories_active_order",
    )

    # 5. products
    await db.products.create_index(
        [("slug", ASCENDING)],
        name="uniq_products_slug",
        unique=True,
    )
    await db.products.create_index(
        [("variants.sku", ASCENDING)],
        name="uniq_products_variant_sku",
        unique=True,
        partialFilterExpression={"variants.sku": {"$type": "string"}},
    )
    await db.products.create_index(
        [
            ("active", ASCENDING),
            ("category_id", ASCENDING),
            ("featured", DESCENDING),
            ("featured_order", ASCENDING),
        ],
        name="idx_products_listing",
    )
    await db.products.create_index(
        [("active", ASCENDING), ("variants.stock", ASCENDING)],
        name="idx_products_stock",
    )
    await db.products.create_index(
        [
            ("name", TEXT),
            ("short_description", TEXT),
            ("description", TEXT),
            ("category_name", TEXT),
        ],
        name="txt_products_search",
    )

    # 6. carts
    await db.carts.create_index(
        [("user_id", ASCENDING)],
        name="uniq_carts_user_id",
        unique=True,
    )

    # 7. orders
    await db.orders.create_index(
        [("order_number", ASCENDING)],
        name="uniq_orders_number",
        unique=True,
    )
    await db.orders.create_index(
        [("user_id", ASCENDING), ("idempotency_key", ASCENDING)],
        name="uniq_orders_user_idempotency",
        unique=True,
    )
    await db.orders.create_index(
        [("user_id", ASCENDING), ("created_at", DESCENDING)],
        name="idx_orders_user_created",
    )
    await db.orders.create_index(
        [("status", ASCENDING), ("created_at", DESCENDING)],
        name="idx_orders_status_created",
    )
    await db.orders.create_index(
        [("payment_status", ASCENDING), ("created_at", DESCENDING)],
        name="idx_orders_payment_created",
    )
    await db.orders.create_index(
        [("created_at", DESCENDING)],
        name="idx_orders_created",
    )
    await db.orders.create_index(
        [("razorpay_order_id", ASCENDING)],
        name="idx_orders_razorpay_order_id",
        unique=True,
        partialFilterExpression={"razorpay_order_id": {"$type": "string"}},
    )
    await db.orders.create_index(
        [("awb_number", ASCENDING)],
        name="idx_orders_awb_number",
    )
    await db.orders.create_index(
        [("shipping_status", ASCENDING), ("created_at", DESCENDING)],
        name="idx_orders_shipping_status_created",
    )

    # 8. settings uses _id as natural primary key
    # 9. translation_cache & translation_failures
    await db.translation_cache.create_index(
        [("source_hash", ASCENDING), ("source_lang", ASCENDING), ("target_lang", ASCENDING)],
        name="uniq_translation_cache_key",
        unique=True,
    )
    await db.translation_cache.create_index(
        [("target_lang", ASCENDING)],
        name="idx_translation_cache_target",
    )
    await db.translation_failures.create_index(
        [("created_at", DESCENDING)],
        name="idx_translation_failures_created",
    )

    # 10. enquiries (catalog + direct buyer enquiries)
    await db.enquiries.create_index(
        [("reference_number", ASCENDING)],
        name="uniq_enquiries_ref",
        unique=True,
    )
    await db.enquiries.create_index(
        [("idempotency_key", ASCENDING)],
        name="uniq_enquiries_idempotency",
        unique=True,
        partialFilterExpression={"idempotency_key": {"$type": "string"}},
    )
    await db.enquiries.create_index(
        [("source", ASCENDING), ("status", ASCENDING), ("created_at", DESCENDING)],
        name="idx_enquiries_source_status_created",
    )
    await db.enquiries.create_index(
        [("created_at", DESCENDING)],
        name="idx_enquiries_created",
    )

    # 11. contact_messages
    await db.contact_messages.create_index(
        [("reference_number", ASCENDING)],
        name="uniq_contact_ref",
        unique=True,
    )
    await db.contact_messages.create_index(
        [("idempotency_key", ASCENDING)],
        name="uniq_contact_idempotency",
        unique=True,
        partialFilterExpression={"idempotency_key": {"$type": "string"}},
    )
    await db.contact_messages.create_index(
        [("category", ASCENDING), ("status", ASCENDING), ("created_at", DESCENDING)],
        name="idx_contact_cat_status_created",
    )
    await db.contact_messages.create_index(
        [("created_at", DESCENDING)],
        name="idx_contact_created",
    )

    # 12. produce_listings & produce_photo_uploads
    await db.produce_listings.create_index(
        [("reference_number", ASCENDING)],
        name="uniq_produce_ref",
        unique=True,
    )
    await db.produce_listings.create_index(
        [("idempotency_key", ASCENDING)],
        name="uniq_produce_idempotency",
        unique=True,
        partialFilterExpression={"idempotency_key": {"$type": "string"}},
    )
    await db.produce_listings.create_index(
        [("status", ASCENDING), ("created_at", DESCENDING)],
        name="idx_produce_status_created",
    )
    await db.produce_photo_uploads.create_index(
        [("file_id", ASCENDING)],
        name="uniq_produce_photo_file_id",
        unique=True,
    )

    # 13. live_catalog
    await db.live_catalog.create_index(
        [("listing_code", ASCENDING)],
        name="uniq_catalog_code",
        unique=True,
    )
    await db.live_catalog.create_index(
        [
            ("active", ASCENDING),
            ("availability", ASCENDING),
            ("crop_category", ASCENDING),
            ("state", ASCENDING),
            ("district", ASCENDING),
        ],
        name="idx_catalog_filters",
    )
    await db.live_catalog.create_index(
        [("created_at", DESCENDING)],
        name="idx_catalog_created",
    )

    # 14. blog_posts
    await db.blog_posts.create_index(
        [("slug", ASCENDING)],
        name="uniq_blog_slug",
        unique=True,
    )
    await db.blog_posts.create_index(
        [("status", ASCENDING), ("published_at", DESCENDING), ("created_at", DESCENDING)],
        name="idx_blog_status_published",
    )
    await db.blog_posts.create_index(
        [("category", ASCENDING), ("status", ASCENDING), ("published_at", DESCENDING)],
        name="idx_blog_category_published",
    )
    await db.blog_posts.create_index(
        [("title", TEXT), ("summary", TEXT), ("tags", TEXT)],
        name="txt_blog_search",
    )

    # 15. payments
    await db.payments.create_index(
        [("order_id", ASCENDING), ("created_at", DESCENDING)],
        name="idx_payments_order_created",
    )
    await db.payments.create_index(
        [("razorpay_order_id", ASCENDING)],
        name="idx_payments_razorpay_order_id",
    )
    await db.payments.create_index(
        [("razorpay_payment_id", ASCENDING)],
        name="uniq_payments_razorpay_payment_id",
        unique=True,
        partialFilterExpression={"razorpay_payment_id": {"$type": "string"}},
    )
    await db.payments.create_index(
        [("status", ASCENDING), ("created_at", DESCENDING)],
        name="idx_payments_status_created",
    )

    # 16. refunds
    await db.refunds.create_index(
        [("order_id", ASCENDING), ("created_at", DESCENDING)],
        name="idx_refunds_order_created",
    )
    await db.refunds.create_index(
        [("razorpay_refund_id", ASCENDING)],
        name="uniq_refunds_razorpay_refund_id",
        unique=True,
        partialFilterExpression={"razorpay_refund_id": {"$type": "string"}},
    )

    # 17. webhook_events (idempotency & audit log)
    await db.webhook_events.create_index(
        [("provider", ASCENDING), ("event_key", ASCENDING)],
        name="uniq_webhook_provider_event_key",
        unique=True,
    )
    await db.webhook_events.create_index(
        [("created_at", DESCENDING)],
        name="idx_webhook_created",
    )

    # 18. shipments
    await db.shipments.create_index(
        [("order_id", ASCENDING)],
        name="uniq_shipments_order_id",
        unique=True,
    )
    await db.shipments.create_index(
        [("awb_number", ASCENDING)],
        name="uniq_shipments_awb_number",
        unique=True,
        partialFilterExpression={"awb_number": {"$type": "string"}},
    )
    await db.shipments.create_index(
        [("shiprocket_order_id", ASCENDING)],
        name="idx_shipments_sr_order_id",
    )

    # 19. shipment_tracking_events
    await db.shipment_tracking_events.create_index(
        [("order_id", ASCENDING), ("event_time", DESCENDING)],
        name="idx_tracking_order_time",
    )
    await db.shipment_tracking_events.create_index(
        [("awb_number", ASCENDING), ("event_fingerprint", ASCENDING)],
        name="uniq_tracking_awb_fingerprint",
        unique=True,
    )

    # 20. invoices
    await db.invoices.create_index(
        [("invoice_number", ASCENDING)],
        name="uniq_invoices_number",
        unique=True,
    )
    await db.invoices.create_index(
        [("order_id", ASCENDING)],
        name="uniq_invoices_order_id",
        unique=True,
    )

    logger.info("MongoDB indexes ensured")


def get_db() -> AsyncDatabase:
    """FastAPI dependency returning the active AsyncDatabase."""
    return db_manager.get_database()


def get_collection_names() -> dict[str, Any]:
    return {
        "users": "users",
        "refresh_tokens": "refresh_tokens",
        "addresses": "addresses",
        "categories": "categories",
        "products": "products",
        "carts": "carts",
        "orders": "orders",
        "settings": "settings",
        "enquiries": "enquiries",
        "contact_messages": "contact_messages",
    }
