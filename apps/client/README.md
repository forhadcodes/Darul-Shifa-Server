# Darul Shifa Doctor Portal — Client (`@darul-shifa/client`)

Next.js App Router frontend for **Darul Shifa Doctor Portal**, a Bangladesh-focused healthcare booking platform where patients find BMDC-verified doctors, book in-person or online consultations, pay in BDT through Stripe, and download PDF receipts and prescriptions.

- **Live site:** https://darul-shifa.vercel.app
- **Repository layout (monorepo):**
  - `apps/client` — this Next.js application (Vercel)
  - `apps/server` — Express + TypeScript + MongoDB API (Render)
  - `packages/shared` — single source of truth for enums, Zod schemas and shared types
- **Design:** deep maroon `#8B1A1A`, coral `#E86A5C`, warm white `#FFF8F6`, charcoal `#2A1A1A`; light + dark themes persisted in `localStorage` before first paint.

## Test Accounts (seeded)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@darulshifa.com` | `Admin@1234` |
| Doctor / Operator | `doctor@darulshifa.com` | `Doctor@1234` |
| Patient | `patient@darulshifa.com` | `Patient@1234` |

The seed script also creates 6 departments, 5 Dhaka clinics, 12 verified specialist doctors (all with `Doctor@1234`, e.g. `kamal.hossain@darulshifa.com`, BMDC registration numbers, BDT fees), chamber slots and patient reviews.

## Features

### Public website
- **Home:** animated hero with quick doctor search, featured verified specialists, department cards, 4-step "How It Works", trust metrics and testimonial slider.
- **Find Doctors (`/doctors`):** search, department, fee range, location and sort filters, server-side pagination, verified badges, wishlist heart, equal-height cards and skeletons.
- **Doctor profile (`/doctors/[id]`):** credentials, BMDC registration, clinic affiliation, reviews, upcoming slots grouped by date, and a booking modal (symptoms → slot hold → Stripe Checkout).
- **Clinics (`/clinics`)** and **How It Works (`/how-it-works`)** with patient/specialist guides, telehealth vs in-person guidance and FAQs.
- **About (`/about`)**, **Contact (`/contact`)** with support ticket form (`ticketId` toast), hotlines and map, plus a branded `404` page.

### Authentication
- Better Auth on Next.js route handlers (`/api/auth/[...all]`) with MongoDB adapter, email/password (min 6 chars, 1 uppercase, 1 lowercase) and Google OAuth.
- JWT plugin exposes `role` (`user | operator | admin`), `status` and `isVerified` claims; public JWKS at `/api/auth/jwks` is verified by the Express server.
- Reload-safe route guards for `/dashboard/*` and `/profile` — sessions hydrate from the cookie with no flicker and no 404/CORS errors.
- Suspended accounts are blocked at sign-in and on the API (`403`).

### Patient portal (`/dashboard/patient`)
- **Appointments:** status badges, cancel pending bookings (ShadCN dialog), view prescriptions and consultation notes, download the prescription as a PDF, and review completed visits (star rating + comment).
- **Wishlist:** saved doctors with quick links to profiles.
- **Payments:** Stripe payment history in BDT, "Unpaid/Paid" display status, and downloadable PDF receipts including the doctor's BMDC registration number.
- **Payment callbacks:** `/payment/success` verifies the Checkout Session and offers the PDF invoice; `/payment/fail` and `/payment/cancel` explain the outcome and let patients retry.
- **AI Assistant (`/ai-assistant`):** symptom chat powered by Gemini through `/api/ai/triage`, with typing indicator, symptom chips, department/urgency badges, recommended doctors and a medical disclaimer.

### Doctor / Operator portal (`/dashboard/operator`)
- **Chamber slots:** create, edit and delete unbooked slots with overlap detection (`409` toast + inline error) and verification guard for unverified doctors.
- **Patient queue:** confirm appointments, start and complete consultations, mark `Present` / `No-Show`, and write or update prescriptions + consultation notes with PDF export.
- **Analytics (`?tab=analytics`):** total revenue, monthly consultation volume chart and average patient rating from MongoDB aggregation pipelines.

### Admin console (`/dashboard/admin`)
- **Overview:** platform revenue, total users, active appointments and top specialties.
- **Doctor verification:** review pending doctors with BMDC registration and license documents; approve or revoke.
- **Users & roles:** search users, change roles, suspend or restore accounts.
- **Departments:** create, edit and delete departments.
- **Bookings & transactions:** full platform booking queue and payment ledger with status filters.

### Documents (`src/lib/pdfGenerator.ts`)
- Dependency-free PDF 1.4 writer (Helvetica, A4) — no heavyweight client library.
- **Invoice/receipt:** patient, appointment, consulting doctor + BMDC number, BDT fee breakdown, transaction and booking references, Stripe note.
- **Prescription & consultation notes:** doctor/patient identity, visit meta, symptoms, prescription, notes, advice block, multi-page flow with automatic line wrapping and `Page x of y` footers.
- File names: `darul-shifa-invoice-<tranId>.pdf` and `darul-shifa-prescription-<appointmentId>.pdf`.

### UI & polish
- Sonner toasts and ShadCN dialogs everywhere — zero `alert()` / `confirm()` / `prompt()` and zero placeholder Lorem Ipsum copy.
- Loading skeletons, empty states, equal-height cards, keyboard-accessible controls, and responsive layouts down to small mobile screens (including a compact two-column dashboard navigation on mobile).
- Realistic Bangladesh medical data: BMDC registration numbers, BDT fees (`৳`), Dhaka clinics and hospitals.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, ShadCN UI primitives (Radix), `tw-animate-css` |
| Motion & icons | Framer Motion, Lucide React |
| Feedback | Sonner toasts, ShadCN Dialog |
| Auth | Better Auth (`better-auth`, `@better-auth/mongo-adapter`, JWT + `jose` on the server) |
| Data access | Single `src/lib/api.ts` fetch layer (Bearer JWT auto-attached) |
| Payments | Stripe Checkout Sessions (BDT × 100 minor units) via the Express server |
| AI triage | Gemini via the server's `/api/ai/triage` endpoint |

## Local Setup

Prerequisites: Node.js `>= 20`, npm workspaces, a MongoDB Atlas cluster (shared by Better Auth and the API), Stripe **test** keys and a Gemini API key.

```bash
# 1. Install all workspaces from the repository root
npm install

# 2. Configure environment variables
#    Copy apps/client/.env.example -> apps/client/.env.local
#    Copy apps/server/.env.example -> apps/server/.env

# 3. Seed the shared Atlas database (admin, operator, patient, doctors, slots, reviews)
npm run seed

# 4. Start the Express API on http://localhost:5000
npm run dev:server

# 5. In a second terminal, start the Next.js client on http://localhost:3000
npm run dev -w @darul-shifa/client
```

### `apps/client/.env.local`

| Variable | Description | Local example |
| --- | --- | --- |
| `DATABASE_URL` | MongoDB Atlas URI — same cluster/database as the server | `mongodb+srv://.../darul-shifa?retryWrites=true&w=majority` |
| `BETTER_AUTH_SECRET` | Better Auth signing secret (`openssl rand -base64 32`) | `...` |
| `BETTER_AUTH_URL` | Public origin of this app (also the JWT issuer) | `http://localhost:3000` |
| `GOOGLE_CLIENT_ID` | Google OAuth client id (optional locally) | `...apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | `...` |
| `NEXT_PUBLIC_API_URL` | Express API origin | `http://localhost:5000` |
| `NEXT_PUBLIC_IMGBB_KEY` | ImgBB API key for avatar uploads | `...` |

Google OAuth redirect URI: `${BETTER_AUTH_URL}/api/auth/callback/google`.

### `apps/server/.env`

| Variable | Description | Local example |
| --- | --- | --- |
| `PORT` | Express port | `5000` |
| `DATABASE_URL` | MongoDB Atlas URI (shared with client) | `mongodb+srv://...` |
| `CLIENT_URL` | Client origin allowed by CORS and used for JWKS fetch | `http://localhost:3000` |
| `NODE_ENV` | Environment | `development` |
| `STRIPE_SECRET_KEY` | Stripe test/live secret key | `sk_test_...` |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key | `pk_test_...` |
| `GEMINI_API_KEY` | Gemini key for AI triage | `...` |

Secrets live only in `.env` / `.env.local`; commit `.env.example` files only.

## Scripts (`apps/client`)

| Command | Description |
| --- | --- |
| `npm run dev -w @darul-shifa/client` | Start Next.js dev server on port 3000 |
| `npm run build -w @darul-shifa/client` | Production build |
| `npm run start -w @darul-shifa/client` | Serve the production build |
| `npm run typecheck -w @darul-shifa/client` | TypeScript check (`tsc --noEmit`) |

Root helpers: `npm run dev:server`, `npm run build:server`, `npm run start:server`, `npm run seed`.

## Project Structure

```
apps/client/src/
├── app/                      # App Router pages + /api/auth/[...all] handler
│   ├── (auth)/login|register
│   ├── doctors/[id]/         # catalog + profile + booking flow
│   ├── ai-assistant/  clinics/  how-it-works/  about/  contact/
│   ├── dashboard/            # /patient, /operator, /admin (+ layout guards)
│   ├── payment/              # success, fail, cancel callbacks
│   └── profile/
├── components/
│   ├── ui/                   # ShadCN primitives
│   ├── layout/               # Navbar, Footer, theme toggle
│   ├── auth/                 # AuthProvider, RequireAuth, guards
│   ├── dashboard/            # patient/, operator/, admin/, DashboardShell
│   ├── doctors/  payment/  home/  ai/ ...
├── lib/                      # api.ts, auth.ts, auth-client.ts, pdfGenerator.ts, format.ts, utils.ts
├── hooks/                    # useToast
└── types/                    # client-side API response types
```

## Deployment

The client and server deploy separately and share one MongoDB Atlas cluster.

1. **Client → Vercel** (project root `apps/client`):
   - Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=https://darul-shifa.vercel.app`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXT_PUBLIC_IMGBB_KEY`, `NEXT_PUBLIC_API_URL=<Render service URL>`.
   - Add `https://darul-shifa.vercel.app/api/auth/callback/google` to the Google OAuth client.
   - Deploy **before** the server so `/api/auth/jwks` is publicly reachable for JWT verification.
2. **Server → Render** (project root `apps/server`):
   - Set `CLIENT_URL=https://darul-shifa.vercel.app`, `DATABASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `GEMINI_API_KEY`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=https://darul-shifa.vercel.app`, Google keys.
   - Health check: `GET /api/health`.
3. **Stripe (test mode):**
   - Webhook endpoint: `POST <server>/api/payments/webhook` (signature verified with the Stripe webhook secret).
   - Checkout `success_url` → `https://darul-shifa.vercel.app/payment/success?session_id={CHECKOUT_SESSION_ID}`, `cancel_url` → `https://darul-shifa.vercel.app/payment/cancel`; the success page calls `GET /api/payments/verify`.
   - All fees are stored in BDT and converted to minor units (`× 100`, `currency: "bdt"`) when the Checkout Session is created.

## Verification

```bash
npm run build -w @darul-shifa/client
npm run typecheck -w @darul-shifa/client
npm run typecheck -w @darul-shifa/server
```

- Reload `/dashboard/patient`, `/dashboard/operator` and `/dashboard/admin` after signing in — the session persists with zero 404/CORS errors.
- Search the client for `alert(`, `confirm(`, `prompt(` or `lorem ipsum` — there should be no matches.

## Known gaps

- Roadmap step 26 (profile editor: name/phone/bio/avatar upload and operator credential + license upload) has not been built; `/profile` currently renders the reload-safe session summary placeholder and the `PATCH /api/users/profile` endpoint is ready on the server.
