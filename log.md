<!-- Running log of the commands used to build this project, with notes. -->
# Command Log

### 1. Git setup
```bash
git init -b main
# Wrote .gitignore: ignores .env, node_modules, .next, build output, logs, editor files, *.pdf
```
**Notes**
- Set up `.gitignore` before the first commit so `.env` (real Google and OpenAI keys) can never be committed.
- `.env.example` is committed instead, with empty values, so others know which settings they need.

### 2. Postgres with Docker Compose
Wrote `docker-compose.yml`: Postgres 16 on port 5434, database `movie_memory`, data kept in volume `movie-memory-data`.
Image uses the full name `docker.io/library/postgres:16` so it works the same in Docker and Podman.

```bash
# Install podman-compose (system Python has no pip, so use uv)
uv tool install podman-compose

# Back up the old hand-made container, then remove it
podman exec movie-db pg_dump -U postgres -d movie_memory > movie_memory_backup.sql
podman rm -f movie-db

# Start Postgres from the compose file
podman compose up -d        # or: docker compose up -d
```
**Notes**
- One compose file means anyone can start the database with one command, so setup is repeatable.
- Port 5434 avoids clashing with other Postgres instances on the machine (5432 is the usual default).
- A named volume keeps data when the container is recreated. `down -v` is the deliberate way to wipe it.
- Backed up before deleting the old container, so nothing was lost by accident.

### 3. Clear the database
```bash
# Drop all tables and the old Prisma migration history
podman exec movie-memory-db psql -U postgres -d movie_memory \
  -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Delete the data volume and start fresh
podman compose down -v
podman compose up -d

# Delete the leftover volume from the old movie-db container
podman volume rm 8be1bef5eff88794412b1b7fc8a5e4b0171b044f08fff1b3c21c519957c8cffd
```
**Notes**
- Started from an empty database so the first Prisma migration matches the schema in this repo exactly.

### 4. Bootstrap Next.js (App Router) — run by hand (Next 16.4.6)
```bash
# Generate in a temp folder, since create-next-app refuses a folder that already has files
cd /tmp && npx create-next-app@latest movie-memory \
  --ts --tailwind --eslint --app --src-dir \
  --import-alias "@/*" --use-npm \
  --no-cache-components --disable-git --yes

# Copy into the project, keeping our own .gitignore
cd /home/prasad/Codes/scowtt-assesment
rsync -a --exclude .gitignore /tmp/movie-memory/ ./
rm -rf /tmp/movie-memory

npm run dev    # http://localhost:3000
```
**Notes**
- App Router: pages run on the server, so they can check the login and read the database before anything reaches the browser.
- `src/` keeps app code apart from config files (`prisma/`, `docker-compose.yml`).
- Turned off Cache Components: every page depends on who is logged in, so page caching adds rules without helping.

### 5. UI for the pages (no backend yet)
```bash
# Pages must be TypeScript, per the spec
mv src/app/login/page.jsx src/app/login/page.tsx
mv src/app/onboarding/page.jsx src/app/onboarding/page.tsx

# Check types, lint and production build
npx tsc --noEmit
npm run lint
npm run build
```
**Notes**
- Each UI piece is its own small component (avatar, profile, movie card, fact card, buttons), and pages just combine them.
- Movie length limits live in one file (`movieRules.ts`) so the form and the server check use the same numbers.
- Fake data lives in one file (`placeholderUser.ts`) with no name or photo, to show the required fallbacks (initials, "Movie fan").
- Buttons are wrapped in `<form>`s so the real login, logout and save actions plug in later without UI changes.

### 6. Research: API routes and Google login (no code yet)
```bash
# Check the newest versions of the auth and database packages
npm view next-auth dist-tags
npm view @auth/prisma-adapter dist-tags
npm view prisma dist-tags
npm view @prisma/client dist-tags
npm view @prisma/adapter-pg dist-tags

# Install auth and database packages (not run yet)
npm install next-auth@beta @auth/prisma-adapter @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 dotenv
npm install -D prisma@7.10.1

# Create the Prisma files, first migration and client (not run yet)
npx prisma init --datasource-provider postgresql
npx prisma migrate dev --name init
npx prisma generate
```
Findings:
- API routes are `route.ts` files under `src/app/api/`. Each one exports `GET`, `PUT` and so on.
- Each API route checks the login itself with `await auth()` and returns 401 if nobody is signed in. The user id always comes from the login, never from the request.
- Chose Auth.js v5 for Google login (other options looked at: Better Auth, Arctic, openid-client, hosted services like Clerk).
- Pinned Prisma to 7.10.1, because npm's `latest` tag for the `prisma` tool points to an 8.0 test release.
- Open decision: Auth.js's standard tables (`User`, `Account`, `Session`, `VerificationToken`) or one `User` table with the login kept in a signed cookie.

**Notes**
- Used a standard login library instead of writing OAuth by hand, because hand-written login code is easy to get wrong.
- Every API route checks the login on its own, rather than relying only on `proxy.ts` (Next 16's new name for middleware).
- Separate tables split who the user is, how they log in and where they're logged in. That gives instant logout and room for more login providers, at the cost of a bigger schema.
- One table is simpler, but a copied login cookie keeps working until it expires. That's the tradeoff to name.

### 7. Research: login tables, Google photo and tokens (no code yet)
```bash
# Download the Auth.js source (outside the project) to see which columns it really writes
npm pack @auth/prisma-adapter@2.11.3
npm view next-auth@5.0.0-beta.32 dependencies   # shows it uses @auth/core 0.41.3
npm pack @auth/core@0.41.3
```
Findings:
- Smallest working schema: `User`, `Account`, `Session`. `VerificationToken` is only for email login, so it is left out.
- From the source: Auth.js always writes `User.emailVerified` (empty for Google), so the column must exist. Token columns can go if `Google({ account: () => ({}) })` stops Auth.js saving Google's tokens.
- Standard practice: find users by (provider, Google id), never by email. Don't join two logins just because the emails match. Store as few provider tokens as possible.
- The Google photo URL comes with the login, so no extra API call is needed. Auth.js only saves it on the first login, so it should be updated on every login.
- Login uses two kinds of token: Google's (used once, during sign-in) and the app's own session token in a cookie (used on every request).
- Wrote a short explainer doc: "OAuth Tables for Movie Memory" (Claude Docs).

**Notes**
- Checked Auth.js's own source instead of guessing which columns it needs, so the trimmed schema won't fail at first login.
- Users are found by Google's id, not email, because an email can change or be given to someone else.
- Google proves who the user is once. After that the app uses its own session cookie, so Google being down doesn't log anyone out.
- No Google tokens are stored, because the app never calls Google APIs. Nothing stored means nothing to leak. Tradeoff: calling Google APIs later means adding the token columns back.

### 8. Recreate the database container and clean up Podman
```bash
# Remove the Movie Memory container (run by hand; the database had no tables)
podman compose down

# Delete unused volumes: 6 unnamed ones left by old containers, old Supabase and old Lyntra copies
podman volume rm <6 unnamed volume ids> supabase_db_Antares supabase_storage_Antares \
  supabase_edge_runtime_Antares backend_lyntra-pgdata docker_lyntra-pgdata

# Delete Podman's test image
podman rmi quay.io/podman/hello:latest

# Recreate Postgres from docker-compose.yml with a fresh volume (run by hand)
podman compose up -d
```
Details:
- The volume is now called `movie-memory-db` in `docker-compose.yml`. The old `scowtt-assesment_movie-memory-data` volume was removed.
- Healthcheck should check the database `movie_memory`, not the container name `movie-memory-db` (still to fix).

**Notes**
- Checked what each volume held and which container used it before deleting, because a deleted volume can't be recovered.
- Kept the live Lyntra database and the images still needed. Only unused leftovers were removed.
- Rebuilding from the compose file proves anyone can set up the database from scratch with one command.

### 9. Prisma setup and first migration (run by hand)
```bash
# Install Prisma 7 (pinned to 7.10.1; Prisma 8 is still a test release) and the Postgres adapter
npm install @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 dotenv
npm install -D prisma@7.10.1

# Create the schema file and config (Prisma made prisma7.config.ts, which it loads automatically)
npx prisma init --datasource-provider postgresql

# Create the User, Account and Session tables and write prisma/migrations/..._init
npx prisma migrate dev --name init

# Generate the typed client into src/generated/prisma (git-ignored)
npx prisma generate

# Check the setup
npx prisma --version    # CLI and client both 7.10.1
npx prisma validate     # schema is valid
```
Still to do:
- Write `src/lib/prisma.ts`: one shared client, kept on `globalThis` in development.
- Optional: add `@@index([userId])` to `Account` and `Session`.

**Notes**
- Pinned Prisma 7.10.1 because the Auth.js adapter is built for it and Prisma 8 isn't a stable release yet.
- Schema is the smallest one Auth.js needs: `User`, `Account`, `Session`, plus our own `favoriteMovie` column.
- The migration file goes into git, so anyone gets the same tables with `prisma migrate dev`.
- One shared client stops hot reload in development from opening a new set of database connections on every save.

### 10. Shared database client (`src/lib/prisma.ts`)
```bash
# Check types and lint for the new file
npx tsc --noEmit
npx eslint src/lib/prisma.ts
```
**Notes**
- Prisma 7 no longer reads the database address from the schema, so the app passes it in through the Postgres adapter (`PrismaPg`).
- One file makes one client. Auth, pages and API routes all import it, so there's only one connection pool.
- In development the client is kept on `globalThis`, because `next dev` re-runs files on save and each new client would leave its connections open.
- Alternative rejected: creating the client inside `auth.ts`. It works, but then the movie API would import the database from the login file.

### 11. Google login setup (`src/auth.ts` + `src/lib/syncGoogleProfile.ts`)
```bash
# Check types (the Auth.js adapter is typed for Prisma 6, the client is Prisma 7) and lint
npx tsc --noEmit
npx eslint src/auth.ts src/lib/syncGoogleProfile.ts
```
**Notes**
- Auth.js handles the Google redirect, the anti-forgery checks and creating users and sessions, so the setup is about 25 lines instead of a hand-written login flow.
- Sessions are rows in the database, not signed cookies, so logging out ends the session right away. Tradeoff: one database lookup per request.
- Google's tokens are not saved (`account: () => ({})`), because the app never calls Google APIs. Nothing stored means nothing to leak.
- Name and photo are refreshed on every login, because Auth.js only saves them when the user is first created.

### 12. Fix two small bugs (Google photos, database health check)
```bash
# Read how Next 16 allows outside images (images.remotePatterns)
grep -n "remotePatterns" node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md
# See the health check failing: Postgres logged "database does not exist" every 5 seconds
podman logs movie-memory-db 2>&1 | tail -5
# Recreate the container so the fixed health check is used (data stays in the volume)
podman compose up -d
# Confirm it is healthy, no new errors, and the tables are still there
podman ps --filter name=movie-memory-db
podman exec movie-memory-db psql -U postgres -d movie_memory -c '\dt'
# Check types
npx tsc --noEmit
# Ask the running app to load a Google photo (expect 200) and an outside photo (expect 400)
curl "http://localhost:3000/_next/image?url=https%3A%2F%2Flh3.googleusercontent.com%2Fa%2Fdefault-user%3Ds96-c&w=64&q=75"
curl "http://localhost:3000/_next/image?url=https%3A%2F%2Fexample.com%2Fa.png&w=64&q=75"
```
**Notes**
- `next/image` only loads outside pictures from sites you allow. Added Google's photo site (`*.googleusercontent.com`) to `next.config.ts`, or real profile photos would fail.
- The health check asked for a database named after the container (`movie-memory-db`) instead of the real one (`movie_memory`). It still said "healthy" because Postgres was up, which hid the bug. The logs showed it.
- Allowed only Google's user-content domain (no query strings) instead of every site, so the app can't be used to fetch random images. Tighter option: `lh3.googleusercontent.com` with path `/a/**`.
- Checked on the running app: a Google photo URL loads (200, PNG), an `example.com` URL is refused (400).

### 13. Finish Google login (route, button, database sessions)
Google Cloud setup (done in the browser, not a command):
1. Create a project, then set up the consent screen as **External** and add your Google account as a test user.
2. Create an OAuth client of type **Web application**.
3. Add origin `http://localhost:3000` and redirect URI `http://localhost:3000/api/auth/callback/google`.
4. Put the client ID and secret in `.env` as `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`, plus `AUTH_SECRET` from `openssl rand -base64 33`.

Code changes: `src/app/api/auth/[...nextauth]/route.ts` (new), `src/components/GoogleSignInButton.tsx`, `src/auth.ts`.
```bash
# Check types after each change
npx tsc --noEmit
# Check the login route answers (expect 200 and Google listed)
curl http://localhost:3000/api/auth/providers
# Check the sign-in starts (expect 302 to accounts.google.com)
curl -i -X POST -d "csrfToken=<token from /api/auth/csrf>" http://localhost:3000/api/auth/signin/google
# Real login test in the browser: not run yet
```
**Notes**
- The login route file is two lines: it hands Auth.js's `GET` and `POST` to Next.js. Without it, the Google redirect and callback return 404.
- The button was a form with no action, so clicking did nothing. It now calls Auth.js `signIn("google")` from a server action, so no login code runs in the browser.
- Added the Prisma adapter and `session: { strategy: "database" }` so users and sessions are saved as rows in Postgres. Alternative rejected: signed-cookie (JWT) sessions. They skip a database lookup, but logout only deletes the cookie and there is no `User` row to hold the favorite movie.
- Google's redirect address must match exactly what is registered in Google Cloud, or login fails with `redirect_uri_mismatch`.

### 14. Fix login error: Account table missing token columns
Error: `Unknown argument access_token` when saving the Google account after login.
```bash
# Add the missing token columns to the Account model, then create and apply the migration
npx prisma migrate dev --name add_account_oauth_fields --config prisma7.config.ts
# Real login test in the browser: not run yet
```
**Notes**
- The Auth.js Prisma adapter saves Google's tokens (`access_token`, `id_token`, etc.) on the Account row. My schema had only the basic columns, so Prisma rejected the save and Auth.js showed a generic "Configuration" error.
- Fix was to match the adapter's documented Account model, via a migration so the change is tracked.
- Alternative rejected: stripping the tokens in a custom `linkAccount`. It avoids storing tokens, but fights the adapter; we may not need them, though, so it is a valid option later.

### 15. Regenerate Prisma client (same `access_token` error came back)
```bash
# Rebuild the Prisma client so it knows the new Account columns
npx prisma generate --config prisma7.config.ts
# Restart `npm run dev`, then retry login in the browser: not run yet
```
**Notes**
- The migration changed the database, but the generated client in `src/generated` was old, so Prisma still rejected `access_token`. A migration and the client are two separate steps.
- `migrate dev` normally regenerates the client; here it did not take effect for the running dev server, so restart it after generating.
- Lesson: after any schema change, check the generated client has the new field before debugging further.

### 16. Delete the orphan user from the failed login
```bash
# Remove the User row left behind when the first login failed (no linked Account)
podman exec movie-memory-db psql -U postgres -d movie_memory -c "delete from \"User\" where id = '<orphan id>';"
# Retry login in a private window: not run yet
```
**Notes**
- `OAuthAccountNotLinked` means a user with that email exists but has no Google account attached. Auth.js refuses to link by email on purpose, so nobody can take over an account.
- The row was left by the earlier failed save (step 14). Deleting it is safe in development; in production you would link or migrate it instead.

### 17. Wire the dashboard to the real user
```bash
# Delete the unfinished stub file (nothing imported it)
rm src/lib/checkOnboarding.ts
# Type-check the project after rewriting the dashboard page
npx tsc --noEmit
```
**Notes**
- The dashboard now reads the logged-in user from the database instead of fake data. No session sends you to `/login`; no favorite movie sends you to `/onboarding`.
- One database read does both jobs (load the user and check onboarding), so no separate helper was needed.
- Fun fact is still a placeholder until the OpenAI call is added.

### 18. Save the favorite movie to the database
```bash
# Type-check after adding the save action and wiring the form
npx tsc --noEmit
```
**Notes**
- Added a server action (`saveFavoriteMovie`) that checks the user is logged in, trims and validates the title, saves it on the User row, then opens the dashboard.
- The form's browser checks (min/max length) are only a convenience; the server repeats them because the browser can be bypassed.
- The user id comes from the session, never from the form, so nobody can save a movie onto someone else's account.

### 19. Finish the onboarding page
```bash
# Type-check after fixing the onboarding page
npx tsc --noEmit
```
**Notes**
- The onboarding page now checks login first, then sends users who already saved a movie to the dashboard, so the form only shows to people who need it.
- Together with the dashboard check, each page sends the user to the right place even if they type the address by hand.
- Page checks only decide what the user sees; the save action repeats the login check because it can be called directly.

### 20. Remove unused syncGoogleProfile
```bash
# Delete the helper nobody calls; the Prisma adapter already saves name and photo on first login
rm src/lib/syncGoogleProfile.ts
npx tsc --noEmit
```
**Notes**
- On first login the Auth.js Prisma adapter creates the user from Google's profile, so name and photo are already saved.
- The helper would only refresh a changed Google name or photo on later logins; skipped because it is not needed yet.
- Unused code was removed rather than left behind; it can be added back in a few lines with an `events.signIn` hook.

### 21. Make the logout button work
```bash
# Type-check after wiring the logout button
npx tsc --noEmit
```
**Notes**
- The button was an empty form; it now runs a server action that calls Auth.js `signOut` with `redirectTo: "/login"`.
- It follows the same pattern as the Google sign-in button, so login and logout look alike.
- The session is deleted on the server, so the redirect cannot be bypassed by going back in the browser.

### 22. Rewrite the README to match the assessment
```bash
# No commands run; README.md rewritten from the take-home PDF (setup, env vars, migrations, architecture, variant, tradeoffs, AI usage)
```
**Notes**
- The PDF asks for setup, env vars, migration steps, architecture, chosen variant and why, tradeoffs, "2 more hours" and an AI note; the README now has each.
- I chose Variant A because the app is already server-focused; the README marks what is done and what is still planned, so it does not claim unbuilt features.
- Remember to update the Status section as the Fact table, cache and tests get built.

### 23. Delete installed agent skill files
```bash
# Remove the Prisma skill folders for each agent tool and the lock file that tracked them
rm -rf .agents .claude .windsurf skills-lock.json
```
**Notes**
- These were copies of Prisma helper instructions for AI tools, not part of the app, so the project builds the same without them.
- `CLAUDE.md` was kept: it holds the project rules and the command log instructions.

### 24. Store generated facts in the database (MovieFact)
```bash
# Add the MovieFact table (user, movie, text, created time)
npx prisma migrate dev --name add_movie_fact --config prisma7.config.ts
# Rebuild the typed client with the new model
npx prisma generate --config prisma7.config.ts
# Type-check after adding saveMovieFact and wiring the dashboard
npx tsc --noEmit
```
**Notes**
- One row per generated fact, linked to the user; deleting a user deletes their facts. Facts are never overwritten, so the newest row is the latest fact (needed for the 60-second cache later).
- The movie title is saved with each fact, so changing favorite movie later does not mix up old facts.
- An index on user, movie and time makes "newest fact for this user and movie" fast.
- OpenAI error messages are not stored, otherwise they would be served later as real facts.

### 25. Add the 60-second fact cache with a lock
```bash
# Start Postgres (port 5434), apply migrations, rebuild the typed client
podman compose up -d
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
# Run the app and Prisma Studio to look at the tables
npm run dev
npx prisma studio --config prisma7.config.ts --port 5555 --browser none
# Remove the old save helper, now replaced by getOrCreateFact
rm src/lib/saveMovieFact.ts
# Type-check after the refactor
npx tsc --noEmit
```
**Notes**
- `getOrCreateFact` returns the newest fact if it is under 60 seconds old; otherwise it asks OpenAI, saves the new fact and returns it.
- A Postgres advisory lock per user and movie makes a second tab wait, then find the fact the first tab just saved, so only one OpenAI call happens. Tradeoff: the lock is held while OpenAI runs, so one slow call holds a database connection.
- `generateFact` now throws on failure (10 second timeout, no retries, so it always ends before the 25 second database transaction limit) instead of returning error text. That lets the caller fall back to an older fact, or show a friendly error if there is none.
- The 60-second rule lives in its own tiny function `isFresh`, so tests can check 59 vs 61 seconds without waiting.

### 26. Group `src/lib` into folders by topic
```bash
# Move each file into db/, facts/, movies/ or users/, and rename latestFact to findLatestFact
mkdir src/lib/db src/lib/facts src/lib/movies src/lib/users
mv src/lib/prisma.ts src/lib/db/
mv src/lib/{generateFact,factCache,getOrCreateFact}.ts src/lib/facts/
mv src/lib/latestFact.ts src/lib/facts/findLatestFact.ts
mv src/lib/{movieRules,saveFavoriteMovie}.ts src/lib/movies/
mv src/lib/{getInitials,placeholderUser}.ts src/lib/users/
# Update every import path to the new folders
grep -rlE "@/lib/|latestFact" src --exclude-dir=generated | xargs sed -i ...
# Type-check after the move
npx tsc --noEmit
```
**Notes**
- One folder per topic (database, facts, movies, users) so related code sits together and a new feature has an obvious home.
- Names say what the function does: `findLatestFact` reads, `getOrCreateFact` decides, `generateFact` only talks to OpenAI.
- Only paths and one function name changed; no behaviour changed, and the type-check still passes.

### 27. Add the fact API route and tests (cache + authorization)
```bash
# First try failed: Vitest 5 needs @types/node 22+, the project has 20
npm install -D vitest vite-tsconfig-paths
# Second try worked: Vitest 3 accepts @types/node 20
npm install -D vitest@3 vite-tsconfig-paths
# Run the tests (11 pass)
npm test
# Type-check
npx tsc --noEmit
```
**Notes**
- `GET /api/fact` takes no user id from the request; it uses the logged-in session only, so one user cannot ask for another user's facts. It answers 401 (signed out), 404 (no movie), 503 (no fact possible).
- Cache tests: 59s is fresh, 60s and 61s are stale; a fresh fact skips OpenAI; a stale one makes a new fact; OpenAI failure returns the old fact, or a friendly error if none.
- Authorization tests: signed-out gets 401 and never reads facts; the route only asks for the session user's facts; the database lookup always filters by user id.
- Tradeoff: tests replace the database and OpenAI with fakes, so they check the logic, not the Postgres lock. A real-database test of two simultaneous requests is the next step.
- Chose Vitest 3 over forcing Vitest 5 with `--force`, to avoid an unsupported dependency mix.

### 28. Update Node type definitions to match Node 24
```bash
# The installed Node is already v24; only the type package was old (20)
npm install -D @types/node@24
# Re-run tests and type-check
npm test
npx tsc --noEmit
```
**Notes**
- The Node runtime was already 24.19; the old part was `@types/node` (version 20), which only describes Node's APIs to TypeScript.
- Matching it to the real runtime avoids wrong type hints, and it removes the version clash that blocked Vitest 5.
- Tests (11) and the type-check still pass; Vitest stays on version 3 for now.

### 29. Handle a rejected OpenAI key explicitly
```bash
# Run the tests (14 pass, 3 new)
npm test
# Type-check
npx tsc --noEmit
```
**Notes**
- A wrong key (HTTP 401) is now spotted by `isBadKeyError`. It logs "check OPENAI_API_KEY" and shows a setup-problem message when no fact is stored.
- A stored fact is still shown if one exists, because an old fact beats no fact.
- Tradeoff: a bad key is a setup error, not a temporary one, so it gets a different message and log line. It still retries 3 times first; skipping retries is a possible next step.

### 30. Add a simple error page
```bash
# Type-check
npx tsc --noEmit
```
**Notes**
- `src/app/error.tsx` catches unexpected crashes (for example the database being down on the dashboard) and shows a short message with a "Try again" button.
- It shows only a reference code, never the real error text, so no internal details leak to the user.
- Tradeoff: it does not catch errors in the root layout itself; that would need a separate `global-error.tsx`.

### 31. Handle a missing OpenAI key
```bash
# Run the tests (17 pass, 3 new)
npm test
# Type-check
npx tsc --noEmit
```
**Notes**
- The OpenAI client used to be created when the file loaded, so a missing key crashed the dashboard before any fallback could run. It is now created on first use in `getOpenAiClient`.
- A missing key throws our own `MissingKeyError`, and `isBadKeyError` treats it like a rejected key, so users see the setup message (or a stored fact).
- Chose our own error class over matching the SDK's message text, because the wording can change between versions.

### 32. Move all types into one file
```bash
# Type-check, tests (17 pass) and lint after the move
npx tsc --noEmit
npm test
npx eslint src
```
**Notes**
- Every type now lives in `src/types.ts`: the fact result, the dashboard user, the database type for fact lookups, and the props of each component and the error page.
- Files only import the types they need, so no behaviour changed.
- Tradeoff: one shared file is easy to find, but it will grow with the app; split it by topic if it gets long.

### 33. Show the dashboard before the fun fact finishes loading
```bash
# Type-check, lint and tests
npx tsc --noEmit
npx eslint src
npm test
```
**Notes**
- The fun fact moved into its own component, `FunFactSection`, wrapped in a Suspense boundary on the dashboard. Profile and favorite movie now appear straight away; a grey placeholder card fills in until the fact is ready.
- Before, the whole page waited on OpenAI (up to many seconds when it was slow or down).
- Tradeoff: the page now shows in two steps, and the fact card may appear a moment later. Not tested in the browser yet.
