# Movie Memory

Sign in with Google, tell the app your favorite movie, and see a fun fact about it on your dashboard.

Built with Next.js (App Router), React, Tailwind, Postgres, Prisma, Auth.js (Google) and the OpenAI API.

## Contents

1. [Getting started](#getting-started): setup, environment variables, database migrations
2. [Architecture overview](#architecture-overview): pages, request flow, login, data, code layout
3. [Variant chosen](#variant-chosen-a-backend-caching-and-correctness)
4. [Key tradeoffs](#key-tradeoffs)
5. [With 2 more hours](#with-2-more-hours)
6. [AI usage](#ai-usage)

---

## Getting started

### Setup

You need Node 20.19 or newer (built and tested on Node 24), and Docker or Podman for the database.

```bash
# 1. Install packages
npm install

# 2. Start Postgres (port 5434)
docker compose up -d        # or: podman compose up -d

# 3. Create your env file, then fill in the values below
cp .env.example .env

# 4. Create the tables and the typed database client
npx prisma migrate dev --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts

# 5. Run the app
npm run dev

# 6. (Optional) Run the tests
npm test
```

Open http://localhost:3000.

### Environment variables

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | Postgres address. The default in `.env.example` matches `docker-compose.yml`. |
| `AUTH_SECRET` | Random string that signs sessions. Make one with `openssl rand -base64 33`. |
| `AUTH_GOOGLE_ID` | Google OAuth client ID. |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret. |
| `OPENAI_API_KEY` | OpenAI key used to write the fun facts. |

For Google, create an OAuth client in Google Cloud Console and add this redirect URL:
`http://localhost:3000/api/auth/callback/google`

All keys stay on the server. None are sent to the browser.

### Database migrations

- Migration files live in `prisma/migrations` and are committed.
- `npx prisma migrate dev --config prisma7.config.ts` applies them (and creates new ones after a schema change).
- On a real server, use `npx prisma migrate deploy --config prisma7.config.ts`.
- The config file is named `prisma7.config.ts`, so the `--config` flag is needed.

---

## Architecture overview

### Pages and routes

| Path | What it does |
| --- | --- |
| `/` | Landing page with "Sign in with Google". |
| `/login` | Google sign-in. |
| `/onboarding` | Asks for the favorite movie. Only shown if none is saved yet. |
| `/dashboard` | Name, email, photo, favorite movie, fun fact, logout. Not logged in means redirect to `/login`. |
| `GET /api/fact` | Returns the logged-in user's fun fact as JSON. Answers 401 (signed out), 404 (no movie saved), 503 (no fact possible). |

The dashboard calls `getOrCreateFact` directly on the server. `/api/fact` is a separate door to the same function, for other clients.

### One dashboard request, step by step

```text
Browser -> /dashboard
  1. Check the session (database)         -> none? go to /login
  2. Load the user                        -> no movie? go to /onboarding
  3. getOrCreateFact(user, movie)
       a. Take a database lock for this user + movie (others wait here)
       b. Newest saved fact under 60 seconds old? -> return it (no OpenAI call)
       c. Otherwise ask OpenAI (10 second limit)
            worked -> save a new MovieFact row, return it
            failed -> return the newest older fact, or a friendly error
       d. If the whole step fails (timeout, database error)
            -> return the newest saved fact, or a friendly error
  4. Render profile, movie and fact
```

### Login

After Google login, a user with no saved movie goes to onboarding. A returning user goes to the dashboard. Each page also checks this itself, so typing a URL by hand still lands in the right place.

### Data (Postgres + Prisma)

- `User`: name, email, photo, favorite movie.
- `Account` and `Session`: required by Auth.js. Sessions are stored in the database, so logging out really ends the session on the server.
- `MovieFact`: user, movie, text, created time. One row per generated fact, never overwritten. An index on user, movie and time makes "newest fact" fast. Deleting a user deletes their facts.

### Saving the movie

A server action trims the title, checks the length (1 to 100 characters), and saves it on the logged-in user. The user id comes from the session, never from the form, so nobody can save a movie onto another account. The browser form also checks length, but only as a convenience.

### Missing Google data

If there is no photo, the app shows the user's initials. If there is no name, it falls back gracefully.

### Code layout

```text
src/app          pages and the /api routes
src/components   small UI pieces (cards, forms, buttons)
src/auth.ts      Google login and database sessions
src/lib/db       the shared Prisma client
src/lib/facts    generateFact (OpenAI only), findLatestFact (read),
                 factCache (60-second rule), getOrCreateFact (decides)
src/lib/movies   movie validation and saving
src/lib/users    initials and placeholder user
prisma/          schema and committed migrations
```

---

## Variant chosen: A (backend: caching and correctness)

Why: the app is mostly server work already (server actions, database sessions, Prisma), so Variant A fits what I built and lets me show careful data modeling and thinking about two requests arriving at once. Variant B would add a second layer of API routes and client state on top.

What was built:
- **Stored facts.** Every generated fact is saved in `MovieFact`.
- **60-second cache.** If the newest fact for this user and movie is under 60 seconds old, it is returned and OpenAI is not called.
- **Burst protection.** A Postgres lock per user and movie. Two tabs refreshing at once create only one fact: the second waits, then finds the fact the first one saved. The lock lives in the database, so it works across several servers, unlike an in-memory lock.
- **Failure fallback.** If OpenAI fails, return the newest stored fact. If there is none, show a friendly error.
- **Tests (11).** The 60-second rule (59 seconds fresh, 60 and 61 stale), cache hit and miss, the OpenAI-failure fallback, and that a user can only read their own facts (signed-out gets 401, lookups always filter by the session user id).

---

## Key tradeoffs

- **Database sessions over JWT.** One extra database read per request, but logout and revoking a session work immediately.
- **Server actions over API routes.** Less code and no extra API to secure. The cost is that the app has no public API for other clients (`/api/fact` is the one exception).
- **Server-side checks repeated on purpose.** Page checks only decide what the user sees. Every action checks login again because actions can be called directly.
- **Database lock over in-memory lock.** A little more code, but it stays correct when the app runs on more than one server.
- **The lock is held while OpenAI runs.** This is what stops duplicate calls, but one slow call keeps a database connection busy. The OpenAI limit (10 seconds, no retries) is kept below the database transaction limit (25 seconds) so the two never clash.
- **Plain database over a cache service like Redis.** Fewer moving parts for a small app.
- **Tests use fakes for the database and OpenAI.** They check the logic quickly, but they do not exercise the real lock.


---

## With 2 more hours

- Add an end-to-end test of the login flow.
- Rate limit fact generation per user.
- Add an edit-movie option on the dashboard.
- Refresh the user's name and photo when it changes in Google.
- Retry OpenAI once with a short wait, without holding the lock for longer.

---

## AI usage

- **Planning.** Claude Code helped plan each step and compare options (for example database sessions vs JWT, lock vs no lock) before I chose.
- **Boilerplate.** It wrote the first version of the Docker setup, Prisma schema, Auth.js wiring, UI components and tests.
- **Fixing errors.** It helped trace real failures: the login error caused by missing token columns on `Account`, the same error returning because the generated Prisma client was stale, a health check that checked the wrong database name, and a Vitest install that failed on Node type versions.
- **Docs first.** Next.js and Prisma are new versions, so I read their docs in the repo instead of trusting AI memory.
- **My review.** I read and type-checked all generated code, ran the tests, removed code nothing used (for example an unused profile-sync file), and kept the design choices myself.
- **Written record.** `log.md` lists every command run and why, so I can explain each step.
