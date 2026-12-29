from fastapi import APIRouter, Depends
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.modules.auth.router import router as auth_router
from app.modules.blog.admin_router import router as admin_blog_router
from app.modules.blog.router import router as blog_router
from app.modules.cart.router import router as cart_router
from app.modules.catalog.admin_router import router as admin_catalog_router
from app.modules.catalog.router import router as catalog_router
from app.modules.categories.admin_router import router as admin_categories_router
from app.modules.categories.router import router as categories_router
from app.modules.contact.admin_router import router as admin_contact_router
from app.modules.contact.router import router as contact_router
from app.modules.dashboard.admin_router import router as admin_dashboard_router
from app.modules.enquiries.admin_router import router as admin_enquiries_router
from app.modules.enquiries.router import router as enquiries_router
from app.modules.inventory.admin_router import router as admin_inventory_router
from app.modules.orders.admin_router import router as admin_orders_router
from app.modules.orders.integrations_router import router as integrations_router
from app.modules.orders.router import router as orders_router
from app.modules.produce_listings.admin_router import router as admin_produce_listings_router
from app.modules.produce_listings.router import router as produce_listings_router
from app.modules.products.admin_router import router as admin_products_router
from app.modules.products.router import router as products_router
from app.modules.settings.admin_router import router as admin_settings_router
from app.modules.settings.router import router as settings_router
from app.modules.translation.admin_router import router as admin_translation_router
from app.modules.translation.router import router as translation_router
from app.modules.users.admin_router import router as admin_customers_router
from app.modules.users.router import router as users_router
from app.shared.responses import ok

api_router = APIRouter()


@api_router.get("/health", tags=["Health"])
async def health_check(db: AsyncDatabase = Depends(get_db)):
    await db.command("ping")
    return ok({"status": "ok", "database": "connected"})


api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(admin_customers_router)
api_router.include_router(categories_router)
api_router.include_router(admin_categories_router)
api_router.include_router(products_router)
api_router.include_router(admin_products_router)
api_router.include_router(admin_inventory_router)
api_router.include_router(cart_router)
api_router.include_router(orders_router)
api_router.include_router(admin_orders_router)
api_router.include_router(integrations_router)
api_router.include_router(enquiries_router)
api_router.include_router(admin_enquiries_router)
api_router.include_router(contact_router)
api_router.include_router(admin_contact_router)
api_router.include_router(produce_listings_router)
api_router.include_router(admin_produce_listings_router)
api_router.include_router(catalog_router)
api_router.include_router(admin_catalog_router)
api_router.include_router(blog_router)
api_router.include_router(admin_blog_router)
api_router.include_router(settings_router)
api_router.include_router(admin_settings_router)
api_router.include_router(admin_dashboard_router)
api_router.include_router(translation_router)
api_router.include_router(admin_translation_router)
