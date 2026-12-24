# Eventide — Backend API Server

Express + TypeScript + PostgreSQL (Prisma) backend powering **Eventide**, an event discovery and ticket booking platform with role-based dashboards, server-verified Stripe payments, and atomic seat inventory locking.

## Problem Statement

Small and mid-sized event organizers often manage ticket sales through manual forms and unverified bank transfers, leading to oversold venues, inconsistent payment records, and chaotic door check-ins. Eventide enforces seat capacity at the database level, verifies every payment on the server via Stripe before confirming tickets, and separates platform operations across three roles.

## Live Links & Repositories

- **Live API Server:** https://eventide-server.vercel.app (`GET /api/v1/health`: https://eventide-server.vercel.app/api/v1/health)
- **Live Frontend App:** https://eventide-frontend.vercel.app
- **Server Repository:** https://github.com/rohan-bhau/Eventide-server
- **Frontend Repository:** https://github.com/rohan-bhau/Eventide-frontend

## Roles & Permissions

| Role | Capabilities |
|---|---|
| `ATTENDEE` | Browse, search, filter, and sort events; book free or paid tickets via Stripe; view booking history and printable ticket receipts; edit attendee notes; cancel eligible bookings before event start; delete unpaid pending attempts |
| `ORGANIZER` | All attendee actions plus upload cover images via server-side ImgBB proxy; create, edit, and delete own events; view attendee bookings for own events; confirm paid tickets, mark check-ins, or cancel bookings; view organizer revenue analytics |
| `ADMIN` | Platform-wide access to view all users, change user roles, block/unblock users (with self-protection guards), moderate all events, audit all Stripe payments, and inspect platform-wide revenue analytics |

## Test Credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@eventide.app` | `Admin@12345` |
| Organizer | `organizer@eventide.app` | `Organizer@12345` |
| Attendee | `attendee@eventide.app` | `Attendee@12345` |

## Tech Stack

- **Runtime & Framework:** Node.js, Express 5, TypeScript (strict mode)
- **Database & ORM:** Neon PostgreSQL, Prisma 6
- **Validation:** Zod (`.strictObject` schemas on body, query, and params)
- **Authentication:** Custom JWT (`jsonwebtoken`), `bcryptjs`, Google OAuth ID token verification (`google-auth-library`)
- **Payments:** Stripe Checkout & Webhooks (Sandbox / Test Mode)
- **Media Uploads:** Multer (memory storage) + server-side ImgBB upload
- **Security:** `helmet`, explicit CORS allowlist with `credentials: true`, `express-rate-limit` on auth and payment routes

## Where the JWT Is Stored and Why

On login, registration, or Google sign-in, the server signs a minimal JWT (`sub` and `role`) and stores it in an **`httpOnly` cookie** (`eventide_token`) rather than `localStorage`:

- **XSS protection:** JavaScript running in the browser cannot read an `httpOnly` cookie via `document.cookie` or `localStorage.getItem()`.
- **First-party same-origin transport:** The Next.js frontend proxies `/api/v1/*` to the backend via `rewrites()`, so the browser stores `eventide_token` as a first-party cookie with `sameSite: "lax"` and `secure: true` in production — avoiding third-party cookie blocking across Chrome, Brave, Safari, and Stripe return redirects.
- **Immediate revocation on block/role change:** On every private request, the `authenticate` middleware verifies the JWT signature and re-fetches `role` and `isBlocked` from PostgreSQL so admin blocks and role changes take effect immediately rather than waiting for token expiration.

## Key Engineering Decision: Atomic Seat Locking & Idempotent Payment Confirmation

A naive read-then-write check (`if (event.availableSeats >= quantity) update(...)`) has a race condition when two users purchase the last remaining seat simultaneously, allowing `availableSeats` to drop below zero.

Instead, `confirmBookingPayment` runs inside a PostgreSQL transaction (`prisma.$transaction`) using a single conditional update:

```ts
const seatUpdate = await tx.event.updateMany({
  where: { id: booking.eventId, availableSeats: { gte: booking.quantity } },
  data: { availableSeats: { decrement: booking.quantity } },
});
```

PostgreSQL enforces the row-level predicate atomically. If `seatUpdate.count === 0`, the transaction rejects with `409 Conflict` instead of overselling. Because both the Stripe webhook (`POST /api/v1/payments/webhook`, mounted with `express.raw()` before `express.json()`) and the return-URL verification endpoint (`POST /api/v1/payments/verify-session`) call the same service, an upfront idempotency check (`if (booking.paymentStatus === "PAID") return booking`) guarantees seats are never deducted twice.

## API Overview (`/api/v1`)

- **Health:** `GET /health`
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `GET /auth/me`, `POST /auth/logout`
- **Uploads:** `POST /uploads/image` (`ORGANIZER`, `ADMIN`)
- **Events:** `GET /events` (search, filter, sort, pagination), `GET /events/mine`, `GET /events/:id`, `POST /events`, `PATCH /events/:id`, `DELETE /events/:id`
- **Bookings:** `POST /bookings/checkout`, `GET /bookings/mine`, `GET /bookings/event/:eventId`, `GET /bookings/:id`, `PATCH /bookings/:id`, `PATCH /bookings/:id/status`, `DELETE /bookings/:id`
- **Payments:** `POST /payments/webhook` (Stripe raw-body signature), `POST /payments/verify-session`
- **Admin:** `GET /admin/users`, `PATCH /admin/users/:id/role`, `PATCH /admin/users/:id/block`, `GET /admin/payments`, `GET /admin/events`
- **Stats:** `GET /stats/attendee`, `GET /stats/organizer`, `GET /stats/admin`

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your values (all variables are validated at startup via Zod in `src/config/env.ts`):
   ```env
   NODE_ENV=development
   PORT=5000
   CLIENT_URL=http://localhost:3000
   DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
   JWT_SECRET=replace-with-a-random-string-of-at-least-32-characters
   JWT_EXPIRES_IN=7d
   GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
   IMGBB_API_KEY=your-imgbb-api-key
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```
3. Run migrations and start the dev server:
   ```bash
   npx prisma migrate dev
   npm run dev
   ```
