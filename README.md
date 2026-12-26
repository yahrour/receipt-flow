# ReceiptFlow

// Runs before every test file, and before any app module is imported.
//
// Setting NODE_ENV to "test" makes the app load the fixed test values in
// src/config/env.ts instead of your real .env file, so tests give the same
// results regardless of your local settings.
process.env.NODE_ENV = "test";ReceiptFlow is an AI-powered expense organizer that turns photos of paper receipts into structured, searchable data. Upload a receipt and it extracts the merchant, amount, date and category automatically, then tracks your spending over time.

## Description

Receipts pile up, and typing them into a spreadsheet never happens. ReceiptFlow removes that step. You snap a photo, the receipt is read for you, and everything lands in a searchable archive with spending analytics. Extracted fields stay editable, and the numbers you care about are summarised by month and by category.

## Demo

https://github.com/user-attachments/assets/e7db7619-692a-4c62-a9d7-a2f4f3cf0aa2

- **AI extraction:** upload a receipt photo and get the merchant, date, amount and category back automatically, validated against a schema.
- **Searchable history:** a searchable archive with cursor-based pagination, so the list stays fast as it grows.
- **Analytics:** monthly totals and average spend, a month-by-month trend, and a category breakdown.
- **Receipt management:** edit any extracted field or delete a receipt from the history view.
- **Preferences:** each user picks a currency, which is applied to new receipts.
- **Accounts:** sign up, sign in, Google sign in, password reset and email change, all through better-auth.
- **Mobile first:** the UI adapts from a simple list on mobile to a data-heavy table on desktop.
- **Hardened API:** Helmet security headers and per-user rate limiting on the AI endpoint.
- **Pluggable extraction:** the AI provider sits behind a port, so it can be swapped without touching the app logic.
- **Demo data:** a seed script creates a populated demo account for local previewing.
- **Dockerized:** one command brings up the whole stack.

## Tech stack

**Frontend**

![React](https://img.shields.io/badge/React_19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?logo=shadcnui&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?logo=reactquery&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-CA4245?logo=reactrouter&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-22B5BF?logoColor=white)

**Backend and data**

![Node.js](https://img.shields.io/badge/Node.js_22-5FA04E?logo=nodedotjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?logoColor=white)
![better-auth](https://img.shields.io/badge/better--auth-000000?logoColor=white)
![Sharp](https://img.shields.io/badge/Sharp-99CC00?logoColor=white)

![Google Gemini](https://img.shields.io/badge/Gemini_3.5_Flash-8E75B2?logo=googlegemini&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?logo=githubactions&logoColor=white)
![Jest](https://img.shields.io/badge/Jest-C21325?logo=jest&logoColor=white)

## Quick start (Docker)

### Prerequisites

- Docker and Docker Compose.
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).
- A Google OAuth client (for Google sign in) and a [Resend](https://resend.com) key (for verification and reset emails), both optional if you only use email/password locally.

### 1. Clone

```bash
git clone https://github.com/yahrour/receipt-flow
cd receipt-flow
```

### 2. Configure

Copy the env examples and fill them in:

````bash
cp backend/.env.example  backend/.env
cp frontend/.env.example frontend/.env
`backend/.env` holds the database, auth and AI settings — see [Environment variables](#environment-variables) for the full list. At minimum set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `FRONTEND_URL` and `GEMINI_API_KEY`.

`frontend/.env` points the app at the API:

```dotenv
VITE_API_BASE_URL="http://localhost:3000"
VITE_APP_URL="http://localhost:8080"
````

### 3. Run

docker compose up --build

````

The app runs at `http://localhost:8080`, and the API at `http://localhost:3000`.

A one-shot `migrate` service runs first and applies the Prisma migrations, then the backend starts.

## Local development

Prerequisites: Node.js 22, a running PostgreSQL instance, and the env files from above. When running outside Docker, set `DATABASE_URL` to point at `localhost` instead of the `db` service.

### Backend

```bash
cd backend
npm ci
npx prisma migrate deploy      # apply migrations
npm run db:seed                # optional: create the demo account + receipts
npm run dev                    # start the API with hot reload
````

### Frontend

```bash
cd frontend
npm ci
npm run dev
```

Vite serves the app (default `http://localhost:5173`).

### Demo account

After seeding, sign in with:

- **Email:** `demo@receiptflow.app`
- **Password:** `Password123!`

The seed is idempotent, it upserts the demo user and regenerates its receipts, so it is safe to run repeatedly.

## Usage

### Add a receipt

1. Sign in and open the add-receipt page.
2. Drop a receipt image JPEG, PNG or WEBP, up to 5 MB.
3. The image is optimized and sent to Gemini, which returns the merchant, date, amount and category.
4. Review the fields, edit anything that looks off, then save it to your history.

### Browse and manage

- Press **Load more** to page through. The list uses cursor-based pagination, so it never scans the whole table.
- Edit or delete any receipt from the list (swipe on mobile, buttons on desktop).

### Analytics

The stats page shows the total and average for the selected month, a month-by-month spending trend, and a per-category breakdown.

## API reference

The API is under `/api`, and the protected routes expect a session cookie.

| Method   | Endpoint                           | Description                      |
| -------- | ---------------------------------- | -------------------------------- |
| `GET`    | `/api/health`                      | Health check                     |
| `POST`   | `/api/receipts/analyze`            | Upload an image and extract data |
| `GET`    | `/api/receipts`                    | List receipts for a month        |
| `POST`   | `/api/receipts`                    | Save an extracted receipt        |
| `PATCH`  | `/api/receipts/:id`                | Update a receipt                 |
| `DELETE` | `/api/receipts/:id`                | Delete a receipt                 |
| `GET`    | `/api/analytics/summary`           | Monthly totals and average       |
| `GET`    | `/api/analytics/months-spending`   | Spend per month for a year       |
| `GET`    | `/api/analytics/category-spending` | Spend per category for a month   |
| `GET`    | `/api/preferences`                 | Read preferences                 |
| `PATCH`  | `/api/preferences`                 | Update preferences               |
| `PUT`    | `/api/users/email`                 | Change email                     |

Authentication is handled by better-auth under `/api/auth/*`.

## How it works

`sharp` resizes the upload to 1200 px wide, auto-rotates it, and converts it to a grayscale JPEG at quality 85. The result is sent to `gemini-3.5-flash` as inline image data, and the model is constrained to return JSON that matches a Zod schema, so the response is validated before it reaches the database. The optimization step keeps image size down, which lowers token cost and latency.

The provider sits behind a small **port** (`src/providers`). A single adapter implements it today, and it is selected from the `PROVIDER` environment variable, so adding or swapping an extraction backend means writing one adapter and one registry entry, the service and routes stay untouched. Cross-cutting concerns live outside the adapter: retry with backoff is a generic `withRetry` decorator, and the provider is constructed once in the composition root.

### Security

- **Helmet** sets sensible security response headers.
- **Rate limiting:** `express-rate-limit` throttles `/api/receipts/analyze` per authenticated user, before the upload is written to disk. better-auth also rate-limits its own auth endpoints.
- **Auth:** session cookies via better-auth, with Google OAuth and email verification.
- **Validation:** every request body and every AI response is validated with Zod.

## Project structure

```
│   └── src/
│       ├── components/       # shared + per-page components
│       ├── hooks/            # react-query hooks
│       ├── layouts/          # app + auth layouts
│       ├── pages/            # route components
│       ├── routes/           # router definition
│       ├── services/         # API client
│       └── lib/ config/ types/ ...
├── backend/                  # Express API
│   ├── prisma/               # schema, migrations and seed
│   └── src/
│       ├── routes/           # routers
│       ├── controllers/      # request handlers
│       ├── services/         # business logic
│       ├── providers/        # AI provider port + adapters
│       ├── middlewares/      # auth
│       └── lib/ config/ schema/ utils/ ...
├── demo/demo.mp4
└── docker-compose.yml
```

## Environment variables

### Backend (`backend/.env`)

| Variable                                    | Description                                                      |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `NODE_ENV`                                  | `development`, `production` or `test`                            |
| `APP_HOST` / `APP_PORT`                     | Host and port the API binds to (default `0.0.0.0:3000`)          |
| `DATABASE_URL`                              | PostgreSQL connection string                                     |
| `BETTER_AUTH_SECRET`                        | Session signing secret — generate with `openssl rand -base64 32` |
| `BETTER_AUTH_URL`                           | Public URL of the API                                            |
| `FRONTEND_URL`                              | SPA origin, used for CORS and auth trusted origins               |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials                                         |
| `GEMINI_API_KEY`                            | Google AI Studio API key                                         |
| `RESEND_API_KEY`                            | Resend key for transactional email                               |
| `PROVIDER`                                  | Active extraction provider (`GEMINI`)                            |

### Frontend (`frontend/.env`)

| Variable            | Description           |
| ------------------- | --------------------- |
| `VITE_API_BASE_URL` | Base URL of the API   |
| `VITE_APP_URL`      | Public URL of the SPA |

## Tests

```bash
cd backend
npm ci
npm run test:coverage
The service layer is covered by Jest, with coverage thresholds enforced in the Jest config.
```

## Contributing

1. Branch off `main` and keep commits in [Conventional Commits](https://www.conventionalcommits.org) style, Husky enforces linting and formatting with lint-staged on commit.
2. Run the checks before opening a pull request:

   ```bash
   cd backend  && npm run type-check && npm run lint && npm run test
   cd ../frontend && npm run lint && npm run build
   ```

3. Open a pull request. CI runs the backend type check, lint and unit tests, and the frontend production build.
