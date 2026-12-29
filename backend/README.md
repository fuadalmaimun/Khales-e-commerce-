# Khales Product — Backend

Node + Express + MongoDB (mongoose), Better Auth, bcryptjs.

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
for testing. If `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in
`.env`, that admin is created on start — in production too.

## Use a real database

Set `MONGODB_URI` in `.env` (e.g. MongoDB Atlas). On start the
server seeds only if the database is empty.

```bash
npm run seed              # seed if empty
npm run seed -- --force   # clear shop data and re-seed (users/orders kept)
npm run create-admin      # create/promote admin from ADMIN_* in .env
```

## Auth

Better Auth is mounted at `/api/auth/*` (`sign-up/email`,
`sign-in/email`, `sign-out`, `get-session`,
`request-password-reset`, `reset-password`). The session token is
returned in the `set-auth-token` response header; send it back as
`Authorization: Bearer <token>`. Roles are exactly `customer` and
`admin` (role is never settable from sign-up). Minimum password
length is 8.

Legacy `users` accounts are mirrored into Better Auth automatically
(same `_id`, same bcrypt hash), so old passwords and order history
keep working. The old `/api/auth/register` + `/api/auth/login`
endpoints and old JWTs are still accepted as a fallback.

Forgot-password emails use Resend when `RESEND_API_KEY` is set
(optional `EMAIL_FROM`); without it, reset requests succeed but no
email is sent. Test everything locally with `npm run test:auth`
(in-memory Mongo, never touches a real database).

## Main endpoints

| Method | Path | Who |
|---|---|---|
| POST | `/api/auth/sign-up/email` | public |
| POST | `/api/auth/sign-in/email` | public |
| POST | `/api/auth/sign-out` | logged in |
| GET | `/api/auth/get-session` | logged in |
| POST | `/api/auth/request-password-reset` | public |
| POST | `/api/auth/reset-password` | public |
| POST | `/api/auth/register` | public (legacy) |
| POST | `/api/auth/login` | public (legacy) |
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
| PUT | `/api/admin/account` | admin |

Order prices, delivery charge and total are always calculated on
the server; stock is decremented when an order is placed and given
back if an admin cancels the order. Delivery: Dhaka ৳70, outside
৳130, free at ৳2000+ (changeable in admin settings).

Seed coupon: `KHALES10` — 10% off, first order only.
