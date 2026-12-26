# ReceiptFlow

[![CI](https://github.com/yahrour/receipt-flow/actions/workflows/ci.yml/badge.svg)](https://github.com/yahrour/receipt-flow/actions/workflows/ci.yml)

ReceiptFlow is an AI powered financial organizer that turns messy paper receipts into structured, searchable data. Upload a photo and Google Gemini 3.5 Flash extracts the merchant, amount, date and category.

## Description

Receipts pile up, and typing them into a spreadsheet never happens. ReceiptFlow removes that step. You snap a photo, the receipt is read for you, and everything lands in a searchable archive with spending analytics. Items you want to fix stay editable, and the numbers you care about are summarised by month and by category.

## Demo

https://github.com/user-attachments/assets/e7db7619-692a-4c62-a9d7-a2f4f3cf0aa2

## Features

- Upload a receipt photo and get merchant, date, amount and category back automatically.
- A searchable archive with cursor based pagination, so the list stays fast as it grows.
- Monthly totals, average spend, a month by month trend and a category breakdown.
- Edit any extracted field, or delete a receipt, from the history view.
- Each user picks a currency, and it is applied to new receipts.
- Sign up, sign in, Google sign in and email change, all through better-auth.
- The UI adapts from a simple list on mobile to a data heavy table on desktop.
- One command brings up the whole stack.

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
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?logoColor=white)
![better-auth](https://img.shields.io/badge/better--auth-000000?logoColor=white)
![Sharp](https://img.shields.io/badge/Sharp-99CC00?logoColor=white)

**AI and infrastructure**

![Google Gemini](https://img.shields.io/badge/Gemini_3.5_Flash-8E75B2?logo=googlegemini&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?logo=githubactions&logoColor=white)
![Jest](https://img.shields.io/badge/Jest-C21325?logo=jest&logoColor=white)

## Quick start

### Prerequisites

- Docker and Docker Compose.
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).
- A Google OAuth client for Google sign in, and a [Resend](https://resend.com) key for verification and reset emails.

### 1. Clone

```bash
git clone https://github.com/yahrour/receipt-flow
cd receipt-flow
```

### 2. Configure

Copy the env examples and fill them in:

```bash
cp backend/.env.example  backend/.env
cp frontend/.env.example frontend/.env
```

`backend/.env` holds the database, auth and AI settings:

- `DATABASE_URL`, the PostgreSQL connection string
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`
- `FRONTEND_URL`, the SPA origin, used for CORS and auth
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `GEMINI_API_KEY`
- `RESEND_API_KEY`
- `PROVIDER`, the active extraction provider (`GEMINI`)

`frontend/.env` points the app at the API:

```dotenv
VITE_API_BASE_URL="http://localhost:3000"
VITE_APP_URL="http://localhost:8080"
```

### 3. Run

```bash
docker-compose up --build
```

The app runs at `http://localhost:8080`, and the API at `http://localhost:3000`.

A one shot `migrate` container runs first. It applies the Prisma migrations, then the backend starts.

## Usage

### Read a receipt

1. Sign in and open the upload page.
2. Drop a receipt image, JPEG, PNG or WEBP, up to 5 MB.
3. The image is optimized and sent to Gemini, which returns the merchant, date, amount and category.
4. Review the fields, edit anything that looks off, then save it to your history.

### Browse and manage

- The history page lists receipts for the selected month, with search by merchant and a category filter.
- Press the Load more button to page through. The list uses cursor based pagination, so it does not page through the whole table.
- Edit or delete any receipt from the list.

### API reference

The API is under `/api` and the protected routes expect a session cookie.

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

### Extraction

`sharp` resizes the upload to 1200 px wide, rotates it, converts it to grayscale JPEG at 85 quality, then sends it to Gemini as inline image data. The model is `gemini-3.5-flash`, and it is asked for JSON that matches a Zod schema, so the response is validated before it reaches the database. The optimization step keeps image size down, which lowers token cost and latency.

The provider sits behind a small port in `src/providers`, chosen by the `PROVIDER` variable, so a different extraction backend can be added without touching the service. Retry with backoff wraps the port, so it applies to any adapter.

### Data

The schema lives in Prisma (`backend/prisma/schema.prisma`). PostgreSQL holds two app tables, `receipts` and `user_preferences`, alongside the better-auth tables. A trigger on the user table creates default preferences for every new user, so no extra setup call is needed. Category is a Postgres enum, and amounts are stored as `Decimal(15, 2)` and validated to be positive.

### Pagination

Receipts are ordered by `id DESC` and fetched in pages of 10. The cursor is the last seen id, base64 encoded, so a page is a single indexed query with no offset scan, and new rows do not shift the pages under the reader.

## Project structure

```
.
├── frontend/                 # React app
├── backend/                  # Express API
│   ├── prisma/               # schema, migrations and seed
│   └── src/                  # routes, controllers, services, providers, lib, schema
├── demo/demo.mp4
└── docker-compose.yml
```

## Tests

```bash
cd backend
npm ci
npm run test:coverage
```

The service layer is covered by Jest, with coverage thresholds enforced in the Jest config.

## Contributing

1. Branch off `main` and keep commits in Conventional Commits style, which Husky enforces with lint-staged on commit.
2. Run the checks before opening a pull request:

```bash
cd backend && npm run type-check && npm run lint && npm run test
cd ../frontend && npm run lint && npm run build
```

3. Open a pull request. CI runs backend type check, lint and unit tests, and the frontend production build.
