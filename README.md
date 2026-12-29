# Khales-e-commerce-

# Khales Product খালেস প্রোডাক্ট — E-commerce Site

Next.js frontend + Node/Express + MongoDB backend. White+green, Bengali-first.
2 user types: **Customer** (register/login, profile, my orders) and **Admin** (full dashboard).

## Run locally
Backend:
```
cd backend
cp .env.example .env   # JWT_SECRET + ADMIN_EMAIL/ADMIN_PASSWORD boshao
npm install
npm run dev            # http://localhost:5000/api
```
`MONGODB_URI` khali thakle in-memory Mongo + auto-seed (16 products) chole — test er jonno perfect, data restart e reset hoy.

Frontend:
```
cd frontend
cp .env.example .env.local
npm install
npm run dev            # http://localhost:3000
```

## Features
- Homepage hero banner carousel (banner-oils → cover → banner-spices, auto-slide, arrows/dots/swipe), promo popup (random banner each entry, admin on/off + per-banner choice, never on /admin), floating WhatsApp button (01324-197067, admin-editable)
- GhorerBazar-style product card (red Best Selling badge via admin `bestSelling` flag, red circle discount badge with actual tk amount, green price + struck `oldPrice`, Save ৳ pill, Add To Cart + Buy Now side by side), Featured Categories carousel, Top Selling Products grid, floating cart tab (items + total), mobile bottom nav Home/Menu/Cart/Search/Account
- Category, product detail, search, cart drawer, guest + logged-in checkout (district→thana, coupon, COD/bKash/Nagad manual, delivery Dhaka ৳70 / outside ৳130), order track, reviews
- Admin: stats, products/categories/banners/coupons CRUD, orders status, customers, settings (phone/WhatsApp/delivery/popup)
- SEO: per-page metadata (Bengali+English), OG/Twitter, canonical, sitemap.xml, robots.txt, Product/Organization/Breadcrumb JSON-LD, clean slugs
- Prices placeholder — admin dashboard theke update hobe. Coupon: KHALES10 (10% first order)

## Deploy baki
Domain mskhales.com kena hoy nai, hosting decide hoy nai. Deploy er age: real MongoDB URI (Atlas), JWT_SECRET, admin email/password, NEXT_PUBLIC_API_URL + NEXT_PUBLIC_SITE_URL set korte hobe.
