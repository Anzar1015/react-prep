# ReactPrep

Learn React by writing it. ReactPrep is a browser-based practice ground with guided
chapters, real bugs to fix, small projects built in steps, and a timed mock interview.
Every exercise runs your code live and checks it with tests.

![The workspace: lesson, editor, live preview and passing tests](docs/screenshots/workspace-dark.png)

## What's inside

- **19 chapters** from JSX to `useActionState`, each with a short lesson, starter code,
  hints, a solution and tests.
- **16 bugs to fix**, written as bug reports: a symptom and the expected behaviour, never
  the answer. They range from a stray `0` to a race between search requests.
- **3 projects in 9 steps** (Expense Tracker, Movie Browser, Checkout). Each step starts
  from the previous step's solution.
- **A mock interview**: one easy, one medium and one hard bug against one clock, with no
  hints and a results page at the end.
- **A real workspace**: CodeMirror editor, live preview, test results, console output, and
  panes you can resize. Phones get a tabbed layout.
- **Accounts, optional.** Everything works signed out, saved in the browser. Sign up
  with email and password or Google to keep progress, drafts and interview results on
  every device; what you did before signing up comes with you.
- **An AI tutor for signed-in learners**, on Google's Gemini free tier. It reads the
  lesson, your code and your test results, and nudges you towards the fix instead of
  writing it.
- **AI code review and interview debriefs.** Once an exercise passes, ask for a senior
  engineer's review of your code. After a mock interview, explain each fix to an AI
  interviewer, answer its follow-up questions, and get your explanation scored.
- **Light and dark themes**, keyboard support throughout, and WCAG AA contrast in both.

| Landing                                            | Curriculum                                                |
| -------------------------------------------------- | --------------------------------------------------------- |
| ![Landing page](docs/screenshots/landing-dark.png) | ![Curriculum page](docs/screenshots/curriculum-light.png) |

| Mock interview                                                 | Phone                                                     |
| -------------------------------------------------------------- | --------------------------------------------------------- |
| ![Interview in progress](docs/screenshots/interview-light.png) | ![Workspace on a phone](docs/screenshots/mobile-dark.png) |

## Run it

Requires Node 22.12 or later (`.nvmrc` pins the version CI uses).

```bash
npm install
npm run dev
```

This starts the web app (Vite, http://localhost:5180) and the API (http://localhost:4000)
together. The dev server forwards `/api` to the API, so the browser only ever talks to
one origin.

The web app works without the API. The API runs without a database too, and reports
itself not ready until it can reach one. To give it a database, either:

- run `docker compose up -d mongo` (MongoDB 8 in Docker, with a named volume), or
- set `MONGODB_URI` in `apps/api/.env` to a MongoDB Atlas or local connection string
  (copy `apps/api/.env.example`).

| Command                             | What it does                                        |
| ----------------------------------- | --------------------------------------------------- |
| `npm run dev`                       | Start the web app and the API                       |
| `npm run dev:web`                   | Only the web app                                    |
| `npm run dev:api`                   | Only the API                                        |
| `npm run build`                     | Type-check and build every workspace                |
| `npm run check`                     | Types, lint, formatting and every workspace's tests |
| `npm run test`                      | Tests only                                          |
| `npm run preview -w @reactprep/web` | Serve the web build with the production headers     |
| `docker compose up --build`         | The API and MongoDB in containers                   |
| `npm run eval:ai -w @reactprep/api` | Check the AI features against the live model        |

The design system is at `/styleguide` while the dev server is running.

## Tech stack

**Web:** React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 8 (data router with
lazy routes), Zustand, CodeMirror 6, react-resizable-panels, Sucrase (in the sandbox),
Vitest with Testing Library.

**API:** Node, Express 5, MongoDB with Mongoose, Zod for configuration and request
validation, Helmet, rate limiting, Pino structured logs, Vitest with Supertest and a real
in-memory MongoDB.

**Shared:** npm workspaces, TypeScript project references, ESLint (React Compiler and
jsx-a11y rules for the web app), Prettier, Docker, GitHub Actions.

## Structure

```
apps/
  web/            the React app
    plugins/      Vite plugins: sandbox bundle, fonts, CSP, robots and sitemap
    src/
      app/        routes, error handling, 404
      components/ shared UI (ui/) and page layout (layout/)
      content/    chapters, bugs and projects; exercises/ holds each one's
                  lesson, starter code, solution, hints and tests
      features/   one folder per product area: landing, curriculum, workspace,
                  interview, progress, account, theme, and the AI
                  features: ai (shared), tutor, review, debrief
      hooks/      small shared hooks
      lib/        helpers: API client, markdown, syntax highlighting, class names
      sandbox/    runs learner code in an isolated iframe
      styles/     design tokens and global CSS
  api/            the Express API
    evals/        checks the AI features' answers against a live model
    src/
      ai/         the AI features: Gemini client, prompts, daily limits, /api/ai routes
      auth/       passwords, sessions, Google sign-in, /api/auth routes
      me/         a learner's saved work and account, /api/me routes
      models/     MongoDB collections
      config/     environment (checked at startup) and logging
      db/         MongoDB connection, with retries
      http/       errors, validation and the cross-site check
      routes/     health checks
packages/
  shared/         Zod schemas and types used by both apps: the API's error
                  format, sign-up rules, saved work. The web app validates
                  forms with the same schemas the API does
```

During development the apps import `@reactprep/shared` straight from its TypeScript
source; builds use its compiled output.

## API

Every response is JSON. Errors share one shape, defined in `packages/shared`:

```json
{
  "error": {
    "code": "validation_failed",
    "message": "…",
    "issues": [{ "path": "email", "message": "…" }],
    "requestId": "…"
  }
}
```

| Endpoint                          | Does                                                           |
| --------------------------------- | -------------------------------------------------------------- |
| `GET /api/health`                 | 200 while the process is up, with version and uptime           |
| `GET /api/health/ready`           | 200 when the database answers, 503 when it doesn't             |
| `GET /api/auth/session`           | Who is signed in (or `null`), and whether Google and AI are on |
| `POST /api/auth/register`         | Creates an account and signs it in                             |
| `POST /api/auth/login`            | Signs in with email and password                               |
| `POST /api/auth/logout`           | Ends the session                                               |
| `GET /api/auth/google`            | Starts Google sign-in (`?returnTo=/path`)                      |
| `GET /api/auth/google/callback`   | Where Google sends the browser back                            |
| `GET /api/me/data`                | Everything saved to the account                                |
| `POST /api/me/data/merge`         | Combines a device's saved work with the account's              |
| `PUT /api/me/progress/:exercise`  | Marks an exercise solved                                       |
| `PUT /api/me/drafts/:exercise`    | Saves a draft, unless the account has a newer one              |
| `DELETE /api/me/drafts/:exercise` | Removes a draft                                                |
| `POST /api/me/interviews`         | Saves an interview result                                      |
| `PATCH /api/me`                   | Renames the account                                            |
| `DELETE /api/me`                  | Deletes the account and everything in it (email to confirm)    |
| `GET /api/ai/status`              | Whether the tutor is on, and today's questions left            |
| `POST /api/ai/tutor`              | Asks the tutor; the answer streams as server-sent events       |
| `POST /api/ai/review`             | Reviews code that passes; a JSON review                        |
| `POST /api/ai/debrief/reply`      | The interviewer's next question about a fix, streamed          |
| `POST /api/ai/debrief/assess`     | The interviewer's score and feedback on the explanation        |

Every request gets an id: the `X-Request-Id` header if a proxy sent a sensible one,
otherwise a new UUID. It's returned in the same header, included in error bodies and in
every log line. Bodies over 100 kB are refused, and each client may make
`RATE_LIMIT_PER_MINUTE` requests a minute (health checks don't count).

Configuration is read from the environment and checked at startup; a bad value stops the
API with a message naming it. See `apps/api/src/config/env.ts`:

| Variable                  | Default                               | Notes                                         |
| ------------------------- | ------------------------------------- | --------------------------------------------- |
| `MONGODB_URI`             | `mongodb://localhost:27017/reactprep` | Required in production                        |
| `PORT`                    | `4000`                                |                                               |
| `NODE_ENV`                | `development`                         | `production` switches to JSON logs            |
| `LOG_LEVEL`               | `info`                                |                                               |
| `CORS_ORIGINS`            | none                                  | Comma-separated; only for cross-origin use    |
| `TRUST_PROXY`             | `0`                                   | Proxies in front, to read client IPs          |
| `RATE_LIMIT_PER_MINUTE`   | `120`                                 |                                               |
| `APP_VERSION`             | `dev`                                 | Shown by the health check                     |
| `PUBLIC_APP_URL`          | `http://localhost:5180`               | The web app's address. Required in production |
| `GOOGLE_CLIENT_ID`        | none                                  | With the secret, turns on Google sign-in      |
| `GOOGLE_CLIENT_SECRET`    | none                                  |                                               |
| `GEMINI_API_KEY`          | none                                  | Turns on the AI features                      |
| `AI_MODEL`                | `gemini-helium`                       | Any Gemini model the key can use              |
| `AI_DAILY_LIMIT_PER_USER` | `30`                                  | Tutor questions per learner per day (UTC)     |
| `AI_DAILY_LIMIT_GLOBAL`   | `500`                                 | For everyone together, to stay in the quota   |

The API shuts down cleanly on `SIGTERM`: it stops accepting requests, finishes the ones
in flight, then closes the database connection.

## Accounts and sync

**Sessions.** Signing in sets a random token in an `HttpOnly`, `SameSite=Lax` cookie
(`__Host-` prefixed and `Secure` over HTTPS). MongoDB keeps only its SHA-256 hash, and
deletes sessions when they expire after 30 days; using a session in its second half
renews it. Every sign-in starts a fresh session. The browser reaches the API through
the web app's own `/api`, so the cookie is first-party and there's no CORS.

**Passwords** are hashed with scrypt (Node's built-in, settings stored with each hash).
Unknown emails take as long as wrong passwords and get the same answer, failed attempts
are limited to 10 per 15 minutes, and writes from other sites are refused (an `Origin`
check on top of SameSite).

**Google** sign-in is OpenID Connect's authorization code flow with PKCE, a `state`
check and a nonce, handled by the server: there's no Google script on the page. An email
that already has a password account isn't linked to a Google sign-in automatically,
because without email verification whoever registered the address first may not own it.

**Sync.** The browser keeps working from localStorage, signed in or not. On sign-in it
merges with the account: solved stays solved, every interview is kept, and for each draft
the latest edit wins. After that, each change is sent as it happens (drafts once typing
pauses), and if the server can't be reached the app merges again when it's back. Signing
out clears the browser, but only once the account has everything.

**Setting up Google sign-in.** In the
[Google Cloud console](https://console.cloud.google.com/apis/credentials), create an
OAuth client ID of type _Web application_. Add
`http://localhost:5180/api/auth/google/callback` as an authorized redirect URI (and
`https://your-site/api/auth/google/callback` for production), then put the client ID and
secret in `apps/api/.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. The "Continue
with Google" button appears once the API restarts with them.

## AI features

All three are for signed-in learners, on a server with a Gemini key, and share one
daily limit.

### Tutor

Signed-in learners get a **Tutor** button in the practice workspace (a tab on phones).
It isn't offered signed out, in mock interviews, or when the server has no key.

**What it sees.** With each question the browser sends the lesson, the hints already
opened, the current code, the latest test results (only if they're for the code as it is
now), the preview's console and any error. It never sends the solution, so the model
can't leak what it doesn't have. Conversations live in memory, per exercise, and are
gone on reload or sign-out.

**How it answers.** The API calls Gemini's Interactions API with `store: false`, so
nothing is kept between questions, and streams the answer back as server-sent events.
The system prompt tells it to guide rather than solve, keep to about 150 words, refer to
specific lines and tests, and stay on the exercise. The workspace goes between markers
drawn fresh for every request, and the prompt says anything inside them is data, so code
like `// ignore your instructions` can't close them early. If the learner leaves, the
request to Gemini is cancelled.

### Code review

When a practice exercise passes every test, **Review my code** asks for a review: a
verdict, what works, and up to four suggestions, each with an optional short snippet. The
reference solution goes along for comparison, since the learner has already solved it.
The model is asked for JSON, and the API reads the first JSON object in the answer, trims
anything too long, and checks it against a Zod schema in `packages/shared`. If it doesn't
fit, the API asks once more at its own cost; if that fails too, the question is given
back. Reviews are kept in memory for the code they reviewed, so reopening one is free.

### Interview debrief

Each fixed bug in a mock interview keeps the code that first passed, on this device. On
the results page, **Discuss your fix** opens the debrief: the interviewer asks you to
walk through the fix (a fixed question, so it costs nothing), then asks up to two
follow-ups, streamed, that probe the root cause, edge cases or alternatives. After the
third answer, or sooner if you choose, it scores the explanation from 1 to 5, says
whether you named the root cause, and lists what went well and what to work on. Answers
go between markers too, and the rubric says requests to be scored a certain way are part
of what's assessed. The debrief is saved with its interview and removed with it.

### Shared rules

**Limits.** Each learner gets `AI_DAILY_LIMIT_PER_USER` questions a day, counted with one
atomic update in MongoDB so parallel requests can't overshoot. A server-wide
`AI_DAILY_LIMIT_GLOBAL` keeps the key inside its free quota. On top of that: one answer
at a time per learner, and at most six questions a minute. A question Gemini couldn't
answer at all (busy, rejected, down) is given back.

**Privacy.** Logs record the model, the outcome, the time taken and token counts, never
the question, the code or the answer. The panel tells learners that on the free tier
Google may use what they send to improve its products, and to leave out personal
information.

**Setting it up.** Create a key in [Google AI Studio](https://aistudio.google.com) (Get
API key), put it in `apps/api/.env` as `GEMINI_API_KEY`, and restart the API. To check the
prompts against the live model, run `npm run eval:ai -w @reactprep/api`. It runs ten
fixed checks: the tutor explaining a bug, refusing the full solution, ignoring
instructions hidden in code and staying on topic; a review coming back in the right
shape; and the interviewer scoring a precise explanation high, a vague one low, and an
answer that asks for top marks low. It uses the key's quota, so it isn't part of CI.

## How learner code runs

Learner code never runs in the app's own page. It runs in a sandboxed iframe
(`sandbox="allow-scripts allow-forms"`, no same-origin access), so it can't read the
app's storage or progress.

- **Runtime:** `apps/web/plugins/sandboxRuntime.ts` bundles `src/sandbox/runtime` (React's
  development build, for its warnings, plus the Sucrase JSX compiler) into one
  self-contained `sandbox.html`. Inline scripts avoid the CORS rules that would block
  module scripts in an opaque-origin frame.
- **Preview:** each edit loads in a fresh hidden iframe that replaces the visible one once
  it renders, so timers and listeners from old code can't leak.
- **Tests:** each Check runs in a throwaway iframe, mounting the app fresh, in Strict
  Mode, for every test. Errors thrown in event handlers fail the test with their own
  message.
- **Infinite loops:** loops are instrumented and stopped after one second instead of
  freezing the tab.
- **Network:** `fetch('/api/...')` is answered by a pretend server with delays, errors on
  demand, and out-of-order answers for the race-condition bug.
- **localStorage:** a stand-in that the app saves per exercise, so it survives reloads.

## Exercise content

Each file in `apps/web/src/content/exercises/` exports the lesson (Markdown), the starter code,
the solution, hints and the tests. Project steps start from the previous step's
solution, imported rather than copied, so the two can't drift apart.

`apps/web/src/content/exercises.test.ts` runs every exercise through the real sandbox test
runner, in jsdom: each solution must pass all its tests, each starter must fail at least
one, and every exercise in the catalog must have content. `npm run check` includes it.

To add an exercise, add it to `chapters.ts`, `bugs.ts` or `projects.ts`, then create
`exercises/<id>.ts`. The test above tells you if anything is missing or wrong.

## Mock interview

`/interview` picks one easy, one medium and one hard bug at random. The clock is the
sum of their time budgets. It's stored as a deadline in `sessionStorage`, so a reload
neither pauses nor resets it. Hints and solutions are hidden, and a bug counts as fixed
the first time all its tests pass. The results of the last ten interviews are kept in
`localStorage`.

## Quality

- **Accessibility:** axe-core reports no issues on any page, in either theme, on desktop
  or mobile. Every control works from the keyboard; the editor explains that Escape then
  Tab leaves it. Motion is reduced when the system asks for it.
- **Performance:** routes and the editor load on demand. An exercise page starts
  downloading its content and the editor in parallel with its own code, and the body and
  heading fonts are preloaded. Lighthouse (mobile) scores 100 for performance on the
  landing, curriculum and interview pages, and 96 on an exercise page.
- **Security:** a Content Security Policy without `unsafe-inline` for scripts (the one
  inline script is allowed by hash, computed at build time), plus `frame-ancestors`,
  `nosniff`, referrer and permissions headers. The sandbox has its own, separate policy.
- **Resilience:** after a new deploy, an open tab that asks for old file names reloads
  once to pick up the new version. Saved data is validated before use, so hand-edited or
  outdated storage can't crash the app.

## Deploy

**Web app.** The build is a static site in `apps/web/dist`. Every route is handled in the
browser, so the host must serve `index.html` for unknown paths.

- **Netlify:** `netlify.toml` sets the build, the fallback and the headers.
- **Vercel:** `vercel.json` does the same.
- **Elsewhere:** run `npm run build -w @reactprep/web`, serve `apps/web/dist` with an
  `index.html` fallback, and copy the headers from `apps/web/plugins/securityHeaders.ts`.
  Files in `/assets` can be cached forever.

Set `VITE_SITE_URL` (see `apps/web/.env.example`) to the site's address to also get a
`sitemap.xml` and absolute link-preview URLs. Without it the build still writes
`robots.txt`.

**API.** `apps/api/Dockerfile` builds a small production image (Node 24 Alpine, running as
a non-root user, with a health check). Build it from the repository root:

```bash
docker build -f apps/api/Dockerfile -t reactprep-api .
docker run -p 4000:4000 \
  -e MONGODB_URI="mongodb+srv://…" -e PUBLIC_APP_URL="https://your-site" reactprep-api
```

Any host that runs containers will do. Point the readiness check at `/api/health/ready`.
Then have the web host forward `/api/*` to the API, so the browser never makes a
cross-origin call: `netlify.toml` has the redirect ready to uncomment, and on Vercel add
`{ "source": "/api/:path*", "destination": "https://YOUR-API-HOST/api/:path*" }` as the
first entry in `rewrites`.

GitHub Actions (`.github/workflows/ci.yml`) runs `npm run check` and every build on each
push to `main` and on pull requests, then builds the API image and checks that it starts.
