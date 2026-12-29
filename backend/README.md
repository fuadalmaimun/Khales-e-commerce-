# Khales Product — Backend

Node + Express + MongoDB (mongoose), JWT auth, bcryptjs.

## Run locally (no MongoDB install needed)

```bash
npm install
cp .env.example .env   # set JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm run dev            # or: npm start
```

API base: `http://localhost:5000/api`

If `MONGODB_URI` in `.env` is empty, the server starts an
**in-memory MongoDB** and auto-seeds categories, products, banners,
coupons and settings. Data resets when the server stops — perfect
for testing. In this memory/dev mode, if `ADMIN_EMAIL` and
`ADMIN_PASSWORD` are set in `.env`, that admin is created on start.

## Use a real database

Set `MONGODB_URI` in `.env` (e.g. MongoDB Atlas). On start the
server seeds only if the database is empty.

```bash
npm run seed              # seed if empty
npm run seed -- --force   # clear shop data and re-seed (users/orders kept)
npm run create-admin      # create/promote admin from ADMIN_* in .env
```

## Auth

Send the token as `Authorization: Bearer <token>`.
Roles are exactly `customer` and `admin`.

## Main endpoints

| Method | Path | Who |
|---|---|---|
| POST | `/api/auth/register` | public |
| POST | `/api/auth/login` | public |
| GET | `/api/auth/me` | logged in |
| PUT | `/api/auth/profile` | logged in |
| GET | `/api/products?category=&search=&sort=price-asc\|price-desc\|new&page=&limit=` | public |
| GET | `/api/products/:slug` | public |
| GET | `/api/categories` `/api/banners` `/api/settings` | public |
| POST | `/api/coupons/validate` | public |
| POST | `/api/orders` | guest or logged in |
| GET | `/api/orders/my` | logged in |
| GET | `/api/orders/track?orderId=&phone=` | public |
| POST | `/api/products/:id/reviews` | logged in |
| GET | `/api/admin/stats` | admin |
| GET/POST/PUT/DELETE | `/api/admin/products` `/categories` `/banners` `/coupons` | admin |
| GET | `/api/admin/orders`, PUT `/api/admin/orders/:id` | admin |
| GET | `/api/admin/customers` | admin |
| PUT | `/api/admin/settings` | admin |

Order prices, delivery charge and total are always calculated on
the server; stock is decremented when an order is placed and given
back if an admin cancels the order. Delivery: Dhaka ৳70, outside
৳130, free at ৳2000+ (changeable in admin settings).

Seed coupon: `KHALES10` — 10% off, first order only.
