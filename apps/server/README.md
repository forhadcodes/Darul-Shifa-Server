# Darul Shifa Doctor Portal — Server (`@darul-shifa/server`)

Express + TypeScript + MongoDB Atlas (native `mongodb` driver) backend API for **Darul Shifa Doctor Portal**.

## Tech Stack
- **Runtime & Framework:** Node.js (`>=20`), Express 4, TypeScript
- **Database:** MongoDB Atlas via native `mongodb` driver (`config/db.ts`, `db/collections.ts`, `db/indexes.ts`, `repositories/`)
- **Auth Verification:** `jose` remote JWKS verification against Better Auth (`CLIENT_URL/api/auth/jwks`)
- **Validation:** Zod (`@darul-shifa/shared` + route validators)
- **Payments:** Stripe Checkout Sessions (`bdt` minor units) with on-demand server-side session verification (no webhooks required)
- **AI Triage:** `@google/genai` (`gemini-3.5-flash-lite`) with in-memory rate limiting

## Environment Variables (`apps/server/.env`)
Copy `.env.example` to `.env`:

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Server port | `5000` |
| `DATABASE_URL` | MongoDB Atlas connection string (shared with client Better Auth) | `mongodb+srv://.../darul-shifa?retryWrites=true&w=majority` |
| `CLIENT_URL` | Frontend origin for CORS & JWKS verification | `http://localhost:3000` |
| `NODE_ENV` | Environment mode | `development` |
| `STRIPE_SECRET_KEY` | Stripe test/live secret key | `sk_test_...` |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key | `pk_test_...` |
| `GEMINI_API_KEY` | Google Gemini API key for `/api/ai/triage` | `...` |

## Local Setup

From the monorepo root:

```bash
npm install
npm run seed          # Populates departments, Dhaka clinics, doctors, slots, reviews
npm run dev:server    # Builds @darul-shifa/shared and starts tsx watch on port 5000
```

Other useful commands:
- `npm run typecheck -w @darul-shifa/server` — TypeScript check
- `npm run build:server` — Build shared + server to `apps/server/dist`
- `npm run start:server` — Run `src/server.ts` without watch

### Seeded Test Accounts
- **Admin:** `admin@darulshifa.com` / `Admin@1234`
- **Operator (Doctor):** `doctor@darulshifa.com` / `Doctor@1234`
- **Patient (User):** `patient@darulshifa.com` / `Patient@1234`

## API Endpoints Overview

### Health & Auth Stub
- `GET /api/health` — Database ping & status
- `GET /api/auth-check` — Protected JWT verification test (`401`/`403`/`200`)

### Public Catalog & Support & AI
- `GET /api/doctors` — Compound search/filter/sort/pagination (`{ data, total, page, pages }`)
- `GET /api/doctors/featured` — Top-rated verified doctors
- `GET /api/doctors/:id` — Doctor profile, reviews, upcoming slots
- `GET /api/departments` — Active medical departments
- `GET /api/clinics` — Partner Dhaka clinics & diagnostic centers
- `GET /api/slots/doctor/:id` — Available appointment slots grouped by date
- `POST /api/support` — Create support ticket (`{ ticketId }`)
- `POST /api/ai/triage` — Symptom triage (`{ reply, department, urgency, disclaimer, doctors }`, `429` rate-limited)

### Patient (`user`)
- `PATCH /api/users/profile` — Update profile (`name`, `phone`, `bio`, `avatar`; operators can also update credential fields)
- `PATCH /api/wishlist/:doctorId` — Toggle favorite doctor
- `POST /api/appointments` — Atomic 10-minute slot hold (`409` on collision)
- `GET /api/appointments/my` — Patient bookings (or operator patient queue)
- `PATCH /api/appointments/:id/cancel` — Cancel `Pending` appointment & release slot
- `POST /api/reviews` — Submit rating/comment (completed visits only)

### Payments (Stripe)
- `POST /api/payments/init` (`user`) — Create Stripe Checkout Session (`{ checkoutUrl, sessionId, tranId }`); `success_url` returns `session_id`, `cancel_url` carries `tranId`
- `GET /api/payments/verify` (`user`) — Verify `?session_id=...` directly with Stripe and return `{ payment, receipt }`; marks Paid + Confirmed + slot booked (or Cancelled when expired)
- `POST /api/payments/cancel` (`user`) — Cancel/expire an open checkout (`{ tranId }` or `{ session_id }`) and update local payment state
- `GET /api/payments/my` (`user`) — Patient payment history
- `GET /api/payments/:tranId/receipt` (`auth`) — Invoice including doctor BMDC registration number

### Operator (`operator`)
- `POST /api/slots`, `PATCH /api/slots/:id`, `DELETE /api/slots/:id` — Verified doctor slot CRUD with overlap guard (`409`)
- `PATCH /api/appointments/:id/status` — Advance `Pending -> Confirmed -> In-Progress -> Completed`
- `PATCH /api/appointments/:id/attendance` — Mark `Present` or `No-Show`
- `PATCH /api/appointments/:id/prescription` — Save prescription & consultation notes
- `GET /api/analytics/operator` — Revenue, monthly volume, average rating

### Admin (`admin`)
- `GET /api/admin/doctors` — List doctors (`?status=all|pending|verified`) with `licenseDocUrl` & `registrationNumber`
- `PATCH /api/admin/doctors/:id/verify` — Approve/reject doctor verification
- `PATCH /api/admin/users/:id/status` — Suspend/reactivate or update user role
- `GET /api/admin/bookings` — All platform bookings
- `GET /api/admin/transactions` — All payment transactions
- `GET|POST|PATCH|DELETE /api/admin/departments` — Department management
- `GET /api/analytics/admin` — Platform revenue, total users, active appointments, top specialties
