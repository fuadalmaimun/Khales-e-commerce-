# খালেস প্রোডাক্ট — Frontend (Khales Product)

Next.js (App Router, TypeScript) + Tailwind CSS e-commerce frontend. Bengali-first UI.

## Run locally

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL / NEXT_PUBLIC_SITE_URL
npm run dev                  # http://localhost:3000
npm run build                # production build
```

## Notes

- Backend API base: `NEXT_PUBLIC_API_URL` (default `http://localhost:5000/api`).
- Auth token in `localStorage` key `khales_token`, user in `khales_user`, cart in `khales_cart`.
- If the backend is unreachable, pages render with built-in fallback seed data
  (`src/lib/data.ts` — 16 products, 5 categories, banners, settings) so the site
  always looks complete; live API data is used automatically when available.
- Floating WhatsApp button on every page (root layout); number comes from admin
  settings (`settings.whatsapp`, editable in `/admin/settings`), fallback `8801324197067`.
- SEO: per-page Bengali+English metadata, Open Graph/Twitter, canonical URLs,
  `sitemap.xml`, `robots.txt`, JSON-LD (Organization/WebSite, Product/Breadcrumb).
