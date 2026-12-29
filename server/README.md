# DorReach Backend API (FastAPI + MongoDB)

Modular backend for DorReach's own retail product selling (**From Farm. For You.**).
Built with **FastAPI**, **official async PyMongo (`AsyncMongoClient`)**, and **Pydantic v2**.

- Storefront Client: `http://localhost:3000`
- Backend API: `http://localhost:8000` (prefix `/api/v1`)
- Swagger Docs: `http://localhost:8000/docs`
- MongoDB: `mongodb://localhost:27017` (database: `dorreach`)

---

## Windows `cmd` Setup Steps

### 1. Create a virtual environment & install dependencies
```cmd
cd /d c:\Dorreach\Dorreach-website\server
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure environment variables
```cmd
copy .env.example .env
```
Review `.env` and update `JWT_SECRET_KEY` and `SEED_ADMIN_*` values before any non-local deployment.

For the client:
```cmd
cd /d c:\Dorreach\Dorreach-website\client
copy .env.example .env
```
Ensure `VITE_API_BASE_URL=http://localhost:8000/api/v1` is set in `client\.env`.

### 3. Start MongoDB (`:27017`)
Ensure MongoDB is running locally (Windows service `MongoDB` or `mongod`).

### 4. Seed initial Admin account and DorReach catalog (both idempotent)
```cmd
cd /d c:\Dorreach\Dorreach-website\server
.venv\Scripts\activate
python scripts\seed_admin.py
python scripts\seed_products.py
```
- `seed_admin.py` creates the admin user defined in `SEED_ADMIN_*` (skips if already present).
- `seed_products.py` copies the 13 product/gallery images into `uploads\products\` and seeds 6 categories + 11 DorReach retail products (pass `--update` to refresh metadata/images without overwriting live variant stock).

### 5. Run the Backend API (`:8000`)
```cmd
cd /d c:\Dorreach\Dorreach-website\server
.venv\Scripts\activate
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Health check: `http://localhost:8000/api/v1/health`

### 6. Run the Frontend Client (`:3000`)
Open a second `cmd` window:
```cmd
cd /d c:\Dorreach\Dorreach-website\client
npm install
npm run dev
```
- Storefront: `http://localhost:3000`
- Customer Account: `http://localhost:3000/account`
- Admin Panel: `http://localhost:3000/admin` (sign in with seeded `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PHONE` + `SEED_ADMIN_PASSWORD`)

### 7. Run Automated Tests (`pytest`)
```cmd
cd /d c:\Dorreach\Dorreach-website\server
.venv\Scripts\activate
pytest -v
```
Tests run against an isolated `dorreach_test` database and drop it before/after each test.

---

## Module Overview (`app/modules/`)
- `auth` — register, login (email or phone, rate-limited), rotating httpOnly refresh cookie w/ reuse detection, logout, `/auth/me`
- `users` — profile, password change, delivery addresses, admin customer directory/history/block
- `categories` — public category listing, admin CRUD, automatic metadata sync to linked products
- `products` — public search/filter/sort/pagination, product detail + related items, admin CRUD, validated local image upload (JPEG/PNG/WebP ≤ 5 MB)
- `inventory` — atomic conditional stock decrement + reverse rollback (no MongoDB transactions required), restore on cancel, low-stock queries
- `cart` — persistent server cart hydrated with live prices/stock, guest cart merge on login with stock capping & warnings
- `orders` — server-calculated totals, frozen snapshots, race-safe `DR-YYYY-NNNN` numbers, `Idempotency-Key` dedupe, admin status/delivery-charge/cancel workflows
- `tracking` — strict order status state machine (`PLACED → CONFIRMED → PACKED → SHIPPED → DELIVERED`, `CANCELLED` rules), status history, courier metadata
- `payments` — `COD` / `MANUAL` methods and separate `PENDING` / `PAID` / `REFUNDED` status history
- `settings` — storefront contact phone, WhatsApp number, email, address, low-stock limit, manual payment instructions
- `dashboard` — admin KPI summary (orders today IST, pending orders, paid revenue, pending payment value, low stock alerts, recent orders)
