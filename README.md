# Bloom & Grind

An online store for specialty coffee and brewing gear, built from scratch for the E-Commerce course (2026–2027).

**Team (group CEN4.H A):** Avram Eliana · Ferraglio Danut

| Member | Owns |
| --- | --- |
| Avram Eliana | A1 Catalog, A2 Search, A3 Cart, A8 Order history, A9 Admin panel, A11 Responsive · B1, B3 |
| Ferraglio Danut | A4 Accounts, A5 Checkout, A6 Payment, A7 Stock, A10 Security, A12 Tests · B2, B6 |

## Stack

Next.js 15 (TypeScript, React, Tailwind CSS) with its own API route handlers · PostgreSQL 16 with the Prisma ORM · NextAuth (Auth.js) credentials login with bcrypt · Zod validation · Vitest · Docker Compose. Stripe (test mode) and Mailtrap are added from week 9.

## Run it with Docker (recommended)

You need Docker Desktop running.

```bash
git clone https://github.com/Proximito/Bloom-and-Grind.git
cd Bloom-and-Grind
cp .env.example .env
docker compose up --build
```

Open http://localhost:3000. On every start the app applies the database migrations and loads the seed data (35 products in 5 categories, 2 delivery methods and the test accounts). The first build takes a few minutes.

Before a real deployment, replace `NEXTAUTH_SECRET` in `.env` with a long random value (`openssl rand -base64 32`).

## Run it without Docker (for development)

You need Node.js 22 and a PostgreSQL 16 database matching `DATABASE_URL` in `.env`. The easiest way is to start only the database container:

```bash
cp .env.example .env
docker compose up -d db
npm install
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

## Test accounts

| Role | Email | Password |
| --- | --- | --- |
| Administrator | admin@bloomgrind.test | Admin123! |
| Customer | customer@bloomgrind.test | Customer123! |

These exist only in the local seed data.

## Tests

```bash
npm test
```

## What works now (P2 prototype)

| Code | Status |
| --- | --- |
| A1 Product catalog | Done: /products (24 per page), /category/[slug], /product/[slug] |
| A2 Basic search | Done: case-insensitive name search with a “no results” message |
| A3 Shopping cart | Done: /cart, quantities checked against stock, logged-in customers |
| A4 User accounts | Done: register, log in, log out, bcrypt hashes, delivery addresses (/account/addresses) |
| A5 Checkout | Done: /checkout with address and delivery method, order created from the cart |
| A6 Sandbox payment | Done in test mode: Stripe Checkout via the REST API, signed webhook at /api/webhooks/stripe |
| A7 Stock management | Done: stock taken when the Stripe webhook confirms payment, given back when a paid order is cancelled, refund if the last unit was sold first |
| A8 Order history | Done: /account/orders and /account/orders/[orderNumber] |
| A9 Admin panel | Done: products (create, edit, photo upload, delete), categories (create, rename, delete), orders (filter by status, status changes) |
| A10 Basic security | Done: Zod validation, Prisma only, admin checks in middleware and handlers, CSRF origin check, webhook signature check |
| A11 Responsive design | Catalog, product and cart pages work at 360 px |
| A12 Automated tests | Unit tests for validation, prices, cart and stock rules, order status, totals, payment confirmation, the webhook signature and photo checks |
| B1 Filtered search | Done: price range, brew method, in stock only, sorting |
| B2 Recommendations | Done: “Customers also bought” on product pages |
| B3 Reviews | Done: rating and comment only from customers who bought the product, average rating on catalog cards, admins can hide a review |
| B6 Email | Done: order confirmation through the Mailtrap sandbox API |

## API endpoints so far

| Method | Route | Access |
| --- | --- | --- |
| GET | /api/products?page&q&category&minPrice&maxPrice&brew&inStock&sort | Public |
| GET | /api/products/[slug] | Public |
| POST | /api/products/[slug]/reviews | Customer who bought the product |
| GET | /api/categories | Public |
| POST | /api/auth/register | Public |
| GET, POST | /api/auth/[...nextauth] (login, logout, session) | Public |
| GET | /api/cart | Customer |
| POST | /api/cart/items | Customer |
| DELETE | /api/cart/items/[productId] | Customer |
| GET, POST | /api/addresses | Customer |
| DELETE | /api/addresses/[id] | Customer |
| POST | /api/orders | Customer (starts the Stripe test payment) |
| POST | /api/webhooks/stripe | Stripe (signature checked) |
| GET | /api/admin/products | Admin |
| PATCH | /api/admin/products/[id] | Admin |
| PATCH | /api/admin/orders/[id] | Admin |

## Payments and email (test mode)

Set these in `.env`. They are the test values only:

- `STRIPE_SECRET_KEY` (starts with `sk_test_`) and `STRIPE_WEBHOOK_SECRET` (starts with `whsec_`). With Docker Compose, the `stripe` service forwards webhooks to the app automatically (it logs in with `STRIPE_SECRET_KEY`); get the secret with `docker compose run --rm --no-deps stripe listen --print-secret`. Without Docker, run `stripe listen --forward-to localhost:3000/api/webhooks/stripe` yourself. A payment made while no listener runs leaves the order `NEW`; resend its event with `stripe events resend <evt_id>`.
- `MAILTRAP_API_TOKEN` and `MAILTRAP_INBOX_ID` for the sandbox inbox. Without them the email is printed in the console. For an EU-region Mailtrap account also set `MAILTRAP_API_HOST=sandbox.api.eu.mailtrap.io` (check the host in the inbox's Integration → API example).

Test card: 4242 4242 4242 4242, any future date, any CVC.

## Project structure

```
prisma/            schema.prisma, migrations, seed.ts, catalog-data.ts
public/products/   product images (generated SVG illustrations)
src/app/           pages and API route handlers
src/components/    shared UI (header, product card, pagination, forms)
src/lib/           database client, auth, validation, catalog queries
src/middleware.ts  admin access check and CSRF origin check
tests/             Vitest tests
```

## AI tools used

-We used Claude (Anthropic) throughout the project. It helped with the initial setup and build configuration, wrote and refined code during development, reviewed our build, suggested implementation approaches, and helped debug issues.
