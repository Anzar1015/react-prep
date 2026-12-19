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
- **Progress and drafts saved in the browser.** There's no account and no server.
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

| Command           | What it does                                            |
| ----------------- | ------------------------------------------------------- |
| `npm run dev`     | Start the dev server                                    |
| `npm run build`   | Type-check and build for production into `dist/`        |
| `npm run preview` | Serve the production build, with the production headers |
| `npm run check`   | Types, lint, formatting and every test                  |
| `npm run test`    | Tests only (`npm run test:watch` to keep them running)  |

The design system is at `/styleguide` while the dev server is running.

## Tech stack

React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 8 (data router with lazy
routes), Zustand, CodeMirror 6, react-resizable-panels, Sucrase (in the sandbox), Vitest
with Testing Library, ESLint with the React Compiler and jsx-a11y rules, and Prettier.

## Structure

```
plugins/        Vite plugins: sandbox bundle, fonts, CSP, robots and sitemap
src/
  app/          routes, error handling, 404
  components/   shared UI (ui/) and page layout (layout/)
  content/      chapters, bugs and projects; exercises/ holds each one's
                lesson, starter code, solution, hints and tests
  features/     one folder per product area: landing, curriculum, workspace,
                interview, progress, theme
  hooks/        small shared hooks
  lib/          helpers: markdown, syntax highlighting, class names
  sandbox/      runs learner code in an isolated iframe
  styles/       design tokens and global CSS
```

## How learner code runs

Learner code never runs in the app's own page. It runs in a sandboxed iframe
(`sandbox="allow-scripts allow-forms"`, no same-origin access), so it can't read the
app's storage or progress.

- **Runtime:** `plugins/sandboxRuntime.ts` bundles `src/sandbox/runtime` (React's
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

Each file in `src/content/exercises/` exports the lesson (Markdown), the starter code,
the solution, hints and the tests. Project steps start from the previous step's
solution, imported rather than copied, so the two can't drift apart.

`src/content/exercises.test.ts` runs every exercise through the real sandbox test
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

The build is a static site in `dist/`. Every route is handled in the browser, so the host
must serve `index.html` for unknown paths.

- **Netlify:** `netlify.toml` sets the build, the fallback and the headers.
- **Vercel:** `vercel.json` does the same.
- **Elsewhere:** serve `dist/` with an `index.html` fallback, and copy the headers from
  `plugins/securityHeaders.ts`. Files in `/assets` can be cached forever.

Set `VITE_SITE_URL` (see `.env.example`) to the site's address to also get a
`sitemap.xml` and absolute link-preview URLs. Without it the build still writes
`robots.txt`.

GitHub Actions (`.github/workflows/ci.yml`) runs `npm run check` and the build on every
push to `main` and on pull requests.
