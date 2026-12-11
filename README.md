# TicketVerse — Event Ticket Booking System

A full-stack Event Ticket Booking System built as a TDD kata for Incubyte's Software Craftsperson Apprenticeship.

- **Backend:** Node.js + Express 5 + MongoDB (Mongoose), JWT authentication, Zod validation
- **Frontend:** Next.js 16 (App Router, React 19) + Tailwind CSS 4
- **Tests:** 66 automated backend tests (Jest + Supertest + `mongodb-memory-server`)

Users can register, log in, browse and search events, book tickets, and cancel their bookings. Admins can create, update and delete events and add seats.

---

## Table of contents

1. [Highlights](#highlights)
2. [Tech stack](#tech-stack)
3. [Repository structure](#repository-structure)
4. [Getting started](#getting-started)
5. [Testing](#testing)
6. [API reference](#api-reference)
7. [Business rules](#business-rules)
8. [Design decisions](#design-decisions)
9. [Screenshots](#screenshots)
10. [TDD and commit history](#tdd-and-commit-history)
11. [My AI Usage](#my-ai-usage)

---

## Highlights

- Token-based auth (JWT) with `user` and `admin` roles.
- Full event CRUD, upcoming-event listing, and multi-criteria search (name, venue, category, date range, price range).
- Booking with **atomic seat decrement** so concurrent requests can never oversell an event.
- Price snapshot on every booking (later price changes do not alter past bookings).
- Cancellation rules: owner only, before the event starts, exactly once, seats returned atomically.
- Responsive, dark-themed SPA with search filters, booking modal, "My bookings" page and an admin dashboard.
- A real MongoDB database (Atlas or local/Docker) — no in-memory database in the application.

## Tech stack

| Layer | Choice |
| --- | --- |
| Runtime | Node.js (built with v26) |
| Web framework | Express 5 |
| Database | MongoDB + Mongoose 8 |
| Auth | JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` |
| Validation | Zod 4 |
| Testing | Jest 30, Supertest, `mongodb-memory-server` |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4 |

## Repository structure

```
.
├── backend/
│   ├── src/
│   │   ├── app.js                 # Express app (exported for tests)
│   │   ├── server.js              # DB connection + HTTP bootstrap
│   │   ├── config/db.js           # Mongoose connection
│   │   ├── controllers/           # auth, event, booking
│   │   ├── middleware/            # auth, validation, error handling
│   │   ├── models/                # User, Event, Booking
│   │   ├── routes/                # /api/auth, /api/events, /api/bookings
│   │   ├── scripts/seedAdmin.js   # admin + demo data seed
│   │   ├── utils/                 # AppError, JWT helper
│   │   └── validators/            # Zod schemas
│   └── tests/                     # Jest suites + shared helpers
├── frontend/
│   ├── app/                       # Next.js App Router pages
│   │   ├── page.js                # Events dashboard + search
│   │   ├── login/  register/
│   │   ├── bookings/              # My bookings
│   │   └── admin/                 # Event management
│   ├── components/                # Navbar, EventCard, BookModal, SearchFilters
│   └── lib/                       # API client, auth context, formatters
├── docs/
│   ├── screenshots/               # UI screenshots
│   └── test-report.txt            # Full Jest run with coverage
├── prompts/                       # Raw AI session export (see below)
├── docker-compose.yml             # Optional local MongoDB
└── README.md
```

## Getting started

### Prerequisites

- Node.js 20+ and npm
- MongoDB (MongoDB Atlas, a local `mongod`, or Docker)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `.env`:

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/ticket-booking
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=1d
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Admin@12345
```

Start a database if you do not have one:

```bash
# from the repository root
docker compose up -d
```

Seed an admin account and demo events (optional):

```bash
npm run seed
```

Run the API:

```bash
npm run dev        # nodemon, or: npm start
```

The API listens on `http://localhost:5000` (`GET /api/health` returns `{ "status": "ok" }`).

### 2. Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:5000/api
npm run dev
```

Open `http://localhost:3000`. If you ran the seed, log in with the admin account from `.env`
(`admin@example.com` / `Admin@12345` by default) or register a normal user.

## Testing

All tests run against an ephemeral MongoDB instance, so no database setup is needed:

```bash
cd backend
npm test               # 66 tests
npm run test:coverage  # with coverage table
```

The full test report with coverage is committed at [`docs/test-report.txt`](docs/test-report.txt).

```
Test Suites: 6 passed, 6 total
Tests:       66 passed, 66 total
```

| Suite | What it covers |
| --- | --- |
| `tests/auth.test.js` | Registration, password hashing, duplicate email, validation, login, JWT guard |
| `tests/events.test.js` | Admin-only CRUD, unique event code, validation, upcoming listing, cascade delete |
| `tests/eventSearch.test.js` | Name/venue/category/date/price filters, combined filters, regex escaping |
| `tests/bookings.test.js` | Booking, seat decrement, price snapshot, invalid tickets, past/sold-out events, concurrency, seats top-up, my bookings |
| `tests/cancellation.test.js` | Owner-only cancel, seat return, double cancel, concurrent cancel, started events |
| `tests/health.test.js` | Health check and JSON 404 handling |

## API reference

Base URL: `/api`. Protected routes require `Authorization: Bearer <token>`.

### Auth

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register `{ name, email, password }` → `{ token, user }` |
| POST | `/auth/login` | Public | Log in `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | User | Current user |

### Events

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/events` | User | Upcoming events, sorted by date |
| GET | `/events/search` | User | `?name=&venue=&category=&dateFrom=&dateTo=&minPrice=&maxPrice=` |
| POST | `/events` | Admin | Create an event |
| PUT | `/events/:id` | Admin | Update an event |
| DELETE | `/events/:id` | Admin | Delete an event (and its bookings) |
| POST | `/events/:id/book` | User | Book `{ tickets }` |
| POST | `/events/:id/add-seats` | Admin | Add `{ seats }` |

### Bookings

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/bookings/me` | User | The logged-in user's bookings |
| POST | `/bookings/:id/cancel` | Owner | Cancel a booking |

### Example

```bash
# register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Syed","email":"syed@example.com","password":"Secret@123"}'

# book two tickets
curl -X POST http://localhost:5000/api/events/<eventId>/book \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"tickets":2}'
```

Error responses are always JSON: `{ "message": "...", "details": ["..."] }` (details for validation errors).

## Business rules

| Rule | Implementation |
| --- | --- |
| Unique event code | Uppercased, unique index; duplicates return `409` on create and update |
| Ticket count | Whole number ≥ 1 and ≤ seats available; invalid requests return `400` and seats unchanged |
| No past events | Booking an event whose date has passed returns `400` |
| Booking record | Stores user, event, tickets, total price snapshot, booking time and status |
| Cancellation | Owner only, before the event starts, once; seats are returned and the status becomes `cancelled` |

## Design decisions

- **Atomic seat reservation.** Seats are decremented with a single conditional update
  (`findOneAndUpdate({ seatsAvailable: { $gte: tickets } }, { $inc: { seatsAvailable: -tickets } })`),
  so two simultaneous requests cannot oversell. If persisting the booking fails, the seats are rolled back.
- **Price snapshot.** `totalPrice` is stored on the booking, so later event price changes do not rewrite history.
- **Atomic cancellation.** The status transition `confirmed → cancelled` is a conditional update, so a
  double cancel (even concurrent) returns `409` and seats are returned exactly once.
- **Admin provisioning.** Registration always creates a `user`; admins come from the seed script, never self-registration.
- **Search safety.** User input is regex-escaped before being used in MongoDB queries.
- **Layered structure.** Routes → middleware → controllers → models keeps concerns separated and testable.
- **App factory.** `app.js` is separate from `server.js` so Supertest can exercise the API without opening a port.

## Screenshots

| Events dashboard | Booking flow |
| --- | --- |
| ![Events](docs/screenshots/02-events.jpeg) | ![Booking](docs/screenshots/03-booking-confirmed.jpeg) |

| My bookings | Admin dashboard |
| --- | --- |
| ![Bookings](docs/screenshots/04-my-bookings.jpeg) | ![Admin](docs/screenshots/05-admin.jpeg) |

| Login | Register |
| --- | --- |
| ![Login](docs/screenshots/01-login.jpeg) | ![Register](docs/screenshots/06-register.jpeg) |

## TDD and commit history

The backend was built test-first. Each feature has a **red** commit (failing tests) followed by a
**green** commit (implementation), plus refactor/fix commits where needed:

```bash
git log --oneline
```

Examples: `test: add failing tests for registration, login and JWT protection` →
`feat: implement user registration, login and JWT auth middleware`.

## My AI Usage

### Tools used

- **OpenCode** (the AI coding agent harness) running **SubQ Savant 1.4**, during the whole build.

### How I used it

- Brainstorming the project structure (backend/frontend split, layering, test layout).
- Writing the Jest/Supertest suites for each business rule, then the Express implementation to make them pass.
- Scaffolding boilerplate: Express app factory, Mongoose models, Zod schemas, JWT middleware.
- Building the Next.js + Tailwind UI (auth pages, events dashboard, booking modal, bookings page, admin dashboard).
- Running the test suite, reading failures, and iterating (for example, one test sent a one-character event name, which validation correctly rejected with `400` before the expected `404`; the test payload was fixed).
- Driving the running app in a browser to verify the end-to-end flow (login → book → my bookings → admin) and capture the screenshots in this README.
- Drafting this README.

### What I verified myself

- The business rules and their edge cases (ticket bounds, past events, double cancel, concurrent oversell).
- That all 66 tests pass and that the app works end to end against a real MongoDB instance.
- Architecture choices: atomic `$inc` guards, price snapshot, cascade delete of bookings.

### Reflection

AI made the red-green-refactor loop much faster: generating a first draft of a failing test and the
matching implementation is quick, so more time went into thinking about edge cases. The main risk is
trusting generated code blindly — the tests are the safety net, and every failure still had to be read
and understood. Commits made with AI assistance credit it as a co-author, as required.

### Chat history

The raw session export is stored unedited in [`prompts/`](prompts/) as JSONL (messages and parts),
with credentials redacted.

---

## License

MIT
