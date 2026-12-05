# 📋 Survey Builder: a mini Google Forms / QuestionPro

A full-stack dynamic form & survey builder. A **Creator** builds a survey (drag & drop, conditional logic), publishes it, and shares a public link. **Respondents** fill it in without logging in, and the Creator sees live charts, a response table and a CSV export.

**🔗 Live demo:** https://survey-frontend-rho.vercel.app
**⚙️ API health:** https://survey-backend-XXXX.onrender.com/api/health
**📦 Repos:** [Frontend](https://github.com/TanvirAhmedCSE/survey-frontend) · [Backend](https://github.com/TanvirAhmedCSE/survey-backend)

> The API runs on Render's free tier and sleeps after 15 minutes of inactivity. The first request can take ~50 seconds to wake it up.

## Features

**Creator**
- Register / login (JWT)
- Dashboard: list, edit, duplicate, delete surveys, copy public link
- Dynamic form builder with **Multiple choice, Short text, Star rating (1-5)**
- **Drag & drop** reordering ([dnd-kit](https://dndkit.com/))
- **Conditional logic** ("show Q2 only if Q1 is *Yes*", with *is* / *is not*)
- Publish / unpublish, with an optional **custom link name** (`/s/customer-feedback`)
- Responses: summary charts (Recharts), response table, delete a response, **CSV export** (Excel-safe, Unicode/Bangla ready)

**Respondent**
- Opens a public link: **no login or password needed**
- Questions appear/disappear live based on earlier answers
- Required-field validation on the client and on the server

## Architecture

```mermaid
flowchart LR
  U[Browser] -->|React SPA| V[Vercel]
  V -->|REST + JWT| R[NestJS API on Render]
  R -->|Prisma| N[(Neon PostgreSQL)]
  P[Respondent] -->|public link /s/:slug| V
  P -->|GET/POST /api/public/...| R
```

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, React Router, dnd-kit, Recharts |
| Backend | NestJS, Passport JWT, class-validator, Throttler |
| Database | PostgreSQL (Neon) via Prisma ORM |
| Hosting | Vercel (frontend), Render (API), Neon (DB), all free tier |

## Key design decisions

**1. The form structure is stored as JSON (`jsonb`).**
Every survey has different questions, so a rigid relational model (one table per question type, options, conditions…) would be heavy. The `Survey.questions` column holds the whole form as a JSON array and `Response.answers` holds `{ questionId: value }`. Adding a new question type needs no migration.

```json
[
  { "id": "q1", "type": "mcq", "label": "Did you use our service?", "options": ["Yes", "No"], "required": true },
  { "id": "q2", "type": "rating", "label": "How was it?", "condition": { "questionId": "q1", "equals": "Yes" } }
]
```

**2. Conditional logic runs on both sides.**
- *Frontend* (`utils/logic.js`) computes which questions are visible, for instant feedback.
- *Backend* (`questions.util.ts`) re-evaluates the same rules on submit: hidden questions are skipped, required + visible + empty → `400`, MCQ answers must be one of the options, ratings must be integers 1-5, and **answers to hidden questions are never stored**. A client can't bypass the rules by calling the API directly.
- A condition may only reference an **earlier** question, which makes circular logic impossible. The builder auto-removes conditions that become invalid after reordering, and the server enforces it as well.

**3. Public vs. protected API.**
`/api/surveys/**` requires a JWT and every query is scoped to the owner. `/api/public/surveys/:slug` (GET + submit) needs no token, only returns what a respondent needs, and only works when `isPublished` is true. Submit has a stricter rate limit (10 req/min/IP).

**4. Neon connection handling.**
`DATABASE_URL` uses the pooled (PgBouncer) connection for the running app; `DIRECT_URL` uses the direct connection for `prisma migrate`.

**5. Security details.** bcrypt password hashing, DTO validation with whitelisting, CORS restricted to the frontend origin, rate limiting, and CSV-injection protection in exports (cells starting with `= + - @` are neutralised).

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | Public | Create account / get JWT |
| GET | `/api/auth/me` | JWT | Current user |
| POST / GET | `/api/surveys` | JWT | Create / list my surveys |
| GET / PATCH / DELETE | `/api/surveys/:id` | JWT | Read / update / delete |
| PATCH | `/api/surveys/:id/publish` · `/unpublish` | JWT | Publish (optional custom `slug`) / unpublish |
| POST | `/api/surveys/:id/duplicate` | JWT | Copy a survey as a draft |
| GET | `/api/surveys/:id/responses` | JWT | All responses |
| DELETE | `/api/surveys/:id/responses/:responseId` | JWT | Delete one response |
| GET | `/api/surveys/:id/responses/export` | JWT | CSV download |
| GET | `/api/surveys/:id/analytics` | JWT | Counts / averages for charts |
| GET | `/api/public/surveys/:slug` | Public | Load a published survey |
| POST | `/api/public/surveys/:slug/submit` | Public | Submit `{ "answers": { ... } }` |

## Run locally

```bash
# 1. Backend (https://github.com/TanvirAhmedCSE/survey-backend)
cp .env.example .env          # set DATABASE_URL, DIRECT_URL, JWT_SECRET
npm install
npx prisma migrate dev --name init
npm run start:dev             # http://localhost:4000/api/health

# 2. Frontend (this repo)
cp .env.example .env          # VITE_API_URL=http://localhost:4000/api
npm install
npm run dev                   # http://localhost:5173
```

## Deployment

- **Neon:** create a project, copy the pooled and direct connection strings.
- **Render (Web Service):** build `npm install && npx prisma generate && npm run build`, start `npm run start:render` (runs `prisma migrate deploy` then the server), health check `/api/health`. Env: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`.
- **Vercel:** Vite preset, env `VITE_API_URL=https://<render-app>.onrender.com/api`. `vercel.json` rewrites all paths to `index.html` so public links work on refresh.

## Possible next steps

More question types (checkbox, dropdown, date), multi-page surveys, per-question analytics filters, response limits / close dates, team sharing, E2E tests (Playwright) and unit tests for the validation logic.