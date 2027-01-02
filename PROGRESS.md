# Progress

## Phase 1 — Skeleton ✅ (16 Oct 2026)

**Built**
- Vite 8 + React 19 + TypeScript 7 app; hash routing; PWA (manifest, icons, Workbox precache of every
  asset, update prompt, iOS install guidance); fonts and libraries bundled locally.
- Storage: `Store` interface with IndexedDB implementation (+ memory fallback), drafts autosave,
  `navigator.storage.persist()`, JSON backup / restore (merge or replace).
- Maths engine: seeded RNG, exact rationals, rational-exponent polynomials, expression AST with
  LaTeX printer, numerical methods, SVG diagram kit.
- Stats library: binomial, normal (Φ, Φ⁻¹), t distribution, PMCC critical values — tested against
  table values.
- Marking engine (first cut): LaTeX/ASCII parser, numeric equivalence, Edexcel accuracy rules,
  exact values, + c detection, lists, coordinates, vectors, intervals/set notation, equations,
  choices, hypothesis tests, form checks, common errors, follow-through, self-marking.
- Pure Year 1 Chapter 13 Integration, end to end: 14 templates (13.1–13.7, deepest at 13.5–13.7),
  each with computed answers, Edexcel-style mark scheme, three hints, common errors, worked
  solution and SVG diagrams; each verified by an independent method.
- Question UI: Edexcel paper styling, per-part checking, feedback, hints, mark scheme with
  self-award ticks, worked solutions, give-up, share links, annotation layer.
- Working area: handwriting canvas (Pointer Events, pressure, coalesced events, perfect-freehand,
  pen/highlighter/eraser, undo/redo, plain/lined/squared paper, grows as you write, pencil-only palm
  rejection, PNG export) and typed working with live KaTeX preview.
- Practice sessions, topics browser, basic progress page, settings.

**Tests**: template suite (14 templates × 300 seeds), stats references, Playwright on
desktop Chrome, iPhone (WebKit), iPad landscape (WebKit) and Pixel (Chromium): answer, wrong-answer
self-marking, drawing, offline, backup/restore.

**Coverage**: 14 templates · 336 verified questions · spec points P8.1–P8.3 covered.

## Phase 2 — Marking engine ✅ (16 Oct 2026)

- Every answer type marks: numeric (awrt, s.f./d.p., 2–3 s.f. for g, tolerance, table-value
  alternatives), exact (fractions, surds, π, e, ln; short decimals treated as exact), expressions
  with form checks, integrals (+ c, additive constant only), equations (any rearrangement or a
  required form), order-free lists (degrees vs radians), coordinates, vectors (i j k or column),
  intervals and set notation (including integer critical regions), choice, structured hypothesis tests.
- Common errors (auto-dropped when they coincide with the right answer for a seed), follow-through,
  self-marking of method lines, a lazy Compute Engine fallback parser.
- Suite: ~430 equivalent/non-equivalent answer pairs plus part-level tests (all green).

## Phase 3 — Content ✅

**Templates: 329 · verified questions in the bank index: 7,896 · spec points with ≥ 3 templates: 89 / 89.**

Every Edexcel 9MA0 spec point now has at least three primary templates, across every chapter of the
Pearson Pure 1 & 2 and Statistics & Mechanics 1 & 2 books. Each template generates text, computed
answers, an Edexcel-style mark scheme, three hints, common errors and a worked solution, and is
checked on 200 seeds by an independent method (numerical calculus, brute-force enumeration,
simulation or direct substitution).

Highlights by area
- **Pure Year 1**: algebra and proof, quadratics, inequalities, graphs, lines, circles, factor
  theorem, binomial expansion, trigonometry (ratios, graphs, identities, equations), 2D vectors,
  differentiation (first principles to optimisation), integration (13.5–13.7 in depth),
  exponentials and logarithms (laws, equations, log graphs of non-linear data, modelling).
- **Pure Year 2**: partial fractions, functions (composite, inverse, range, modulus, modelling),
  sequences and series (recurrence, sigma, AP, GP, sum to infinity, modelling), radians and small
  angles, sec/cosec/cot and inverse trig, addition/double-angle formulae and R cos(θ − α), identity
  proofs, trig modelling, parametric equations, chain/product/quotient rules, connected rates,
  implicit and parametric differentiation, numerical methods, integration in depth (standard,
  substitution, parts, partial fractions, trapezium rule, limits of sums, differential equations),
  3D vectors.
- **Statistics**: sampling and the large data set, measures and representations, histograms,
  correlation and regression, probability (Venn, trees, two-way tables, conditional, modelling),
  binomial and normal distributions, choosing a distribution, hypothesis tests.
- **Mechanics**: units and derived quantities, kinematics (language, graphs, suvat, vertical
  motion, variable acceleration, 2D vectors), forces and Newton's laws (connected particles,
  pulleys, inclined planes, friction, dynamics in a plane), projectiles, moments (rods, tilting,
  ladders).

Engine improvements made along the way: interval answers accept either strict or non-strict
inequalities where Edexcel does, and accept f(x), g⁻¹(x) etc. for ranges; the validator now catches
un-interpolated `${…}` text and double backslashes; the LaTeX printer separates symbols from
following letters (π r, not \\pir); degree units print without a stray space.

**Fixed questions: 158** — proof (deduction, exhaustion, counter-example, contradiction, spotting errors),
explaining and interpreting in Pure, statistics interpretation and hypothesis-test language, large data
set knowledge (Met Office stations, units, “tr”, n/a, Perth's seasons, sampling from it) and mechanics
modelling assumptions. Proofs are self-marked against a model proof; the rest are auto-marked
multiple choice. They work as single-seed question types, so practice, review and progress handle
them like any other question. Multiple-choice options are shown in a stable shuffled order so the
correct answer is never always first.

## Phase 4 — Modes, mocks, dashboard, reference ✅

- **Practice modes**: topic (chapter / spec point / question type), mixed (everything, or Pure /
  Statistics / Mechanics), and **review** — spaced repetition by question family (FSRS), most
  overdue first.
- **Today's set**: five questions picked for you each day (due reviews, weakest chapters, something
  new), with instant feedback.
- **Mock papers**: Paper 1, Paper 2 (Pure, 100 marks), Paper 3 (Statistics section then Mechanics
  section, 50 + 50), half papers and section practice; 1.2 minutes per mark; questions drawn at
  random, easier first, one per family. **Timed sets** for any area or chapter (10–50 marks).
- **Exam conditions**: countdown, autosaved answers and per-question working, no marking until you
  finish (or time runs out). **Results**: score by section, time per mark, and a review of each
  question with your answer, feedback, mark scheme (tick method marks you earned) and worked solution.
- **Sharing**: single questions and whole sets have links that reproduce exactly the same questions.
- **Progress dashboard**: weekly trend, red/amber/green by chapter and by spec point, time per mark
  by area against exam pace, most frequent mistakes, mock/timed history, recent questions; each
  question page shows your history with that question type.
- **Reference**: formulae (Pure, Statistics, Mechanics) and statistical tables generated in the app
  (cumulative binomial for n = 5…50, normal percentage points, PMCC critical values).
- Settings: delete all progress (with confirmation).
- Fixed a crash when a new question arrived in the same render as a route change.

**Tests**: 1,707 unit tests (templates, fixed questions, marking pairs, stats, sets, dashboard
statistics) and 36 Playwright runs across desktop Chrome, iPhone and iPad (WebKit) and Pixel
(Chrome), including an exam set end to end and the generated tables.

## Phase 5 — Accessibility, performance, polish ✅

- **Accessibility**: axe-core (WCAG 2.1 A/AA and best practice, moderate impact or worse) runs on
  every main page, a question with a diagram, fixed questions (including options that are all
  maths), and the exam view, in light and dark mode on all four devices. Fixed along the way: tab
  structure, a keyboard-focusable working canvas, duplicate diagram roles, dark-mode contrast,
  heading order, and accessible names for maths-only options (a spoken version: "x squared",
  "1 over 2", "H sub 0").
- **Performance** (Lighthouse mobile, simulated slow 4G; accessibility, best practices and SEO are
  100 on every page):

  | page | performance | | page | performance |
  |---|---|---|---|---|
  | home | 98 | | progress | 93 |
  | topics | 97 | | settings | 93 |
  | chapter | 96 | | review | 92 |
  | exams | 96 | | practice | 91 |
  | reference | 94 | | question pages | 90 |

  Desktop question page: 100. Main bundle 877 KB → 460 KB (115 KB gzipped): pages load on demand,
  the bank index is separate from the maths engine, the HTML carries a static app frame (generated
  from the same nav and icons) and a preload map so a deep link fetches its page and question
  chapter alongside the main bundle, KaTeX fonts are preloaded, banners float rather than shift
  the layout, and a saved dark theme applies before first paint.
- **Robustness**: a page whose code fails to download (an old tab after an update, or offline before
  caching finished) shows Reload / Home instead of a blank screen.
- **iPad / Apple Pencil**: pressure, coalesced events, Pencil-only mode with palm rejection and
  iOS stylus-touch filtering; drawing is covered by the tablet WebKit e2e run.
- Docs: README feature list and quality bars; CONTRIBUTING covers fixed questions and sets.

**Tests**: 1,725 unit tests and 154 Playwright runs across the four devices (13 app flows — offline on Chromium only — plus
axe on 13 views in light and dark) — all green.

**Deploy**: live at https://iolomaths.co.uk/ (and still https://iolom.github.io/maths-practice/), both deployed by CI on every push.

## Phase 6 — More questions, past papers, flashcards, predicted grade ✅ (23 Oct 2026)

- **Questions**: 349 question types and **62,948 verified questions** (the bank keeps up to 200
  distinct verified seeds per type, stored as compact seed runs). New: binomial expansion for
  rational n (approximating surds, partial fractions then expand, finding n and k, products), and
  13 long exam-style questions (10–14 marks) across Pure, Statistics and Mechanics with a
  "Long questions" practice mode.
- **Past papers (PPQ)**: every 9MA0 paper from June 2018 to June 2025 (31 papers) indexed
  question by question — topic, marks and the matching question types — with links to Pearson's
  question papers and mark schemes (no Pearson content is copied). Question pages show "Past paper
  questions on this topic"; chapters show PPQ counts; a past-papers page filters by year, paper and
  topic and builds a timed set on any paper's topics.
- **Predicted grade** from mock papers using the June 2023–2026 grade boundaries.
- **Flashcards** (89 cards: formulae to learn and key facts, FSRS spaced repetition) and
  **calculator tips** on the formulae page.
- Sync between devices, admin-made logins and AI reading/marking of handwriting (built on a
  Cloudflare Worker) were built and then removed at the owner's request: the app stays a static,
  offline site with no server. Moving progress between devices is the backup file.
- **CI**: e2e runs in the Playwright container (42 → 9 minutes).

## Phase 7 — Past-paper marks, countdown, printing, logins on the device ✅ (23 Oct 2026)

- **Real past-paper marks** (`src/lib/paper-results.ts`): on the past papers page, enter your mark
  for each question (capped at its maximum) after marking the official paper. Each paper shows your
  score and a grade on that year's boundaries (or the latest); Progress lists the papers you've
  marked and the topics where real papers lose you marks (a question's dropped marks are shared
  between the topics it tests), with practice links. Finished papers count towards the predicted
  grade alongside app mocks.
- **Exam countdown**: your three exam dates in Settings; the home page counts down calendar days.
- **Printable papers** (`#/print/<set>`): any mock or timed set as a paper — instructions, questions
  and diagrams, lettered options, ruled answer lines (borders, so they print), then the mark scheme
  from a new page, optionally with worked solutions. Black on white whatever the theme.
- **Logins on the device** (`src/lib/logins.ts`, `src/pages/Logins.tsx`): Settings → Set up logins
  makes your admin login (keeping the progress already there); Manage logins makes logins for
  people with a temporary password (changed at first sign-in), resets passwords, shares admin and
  removes logins (and their data). Each login has its own IndexedDB database and settings; signed
  out, the app shows only a "Who's practising?" screen. A setup link (`#/join?c=…`, name and
  username only) makes someone's login on their own device, where they choose the password.
  Passwords are salted PBKDF2. There is no server, so logins don't follow people between devices
  (backups do).

## Phase 8 — Logins on every device, study group, daily goal ✅ (24 Oct 2026)

- **Online logins on Supabase** (free plan; the owner signs in with GitHub): `supabase/migrations`
  (profiles, progress, stats, assignments, results; row-level security: your own progress only,
  members see names and weekly totals, only admins set work; `save_progress` saves with a version so
  devices merge rather than overwrite), `supabase/functions/admin` (make, reset, switch off, remove
  logins; the only code with the secret key), auth with sign-up off and usernames as
  `<name>@login.invalid`. The app uses the publishable key only (`src/lib/cloud.ts`) and loads the
  Supabase client only when needed.
- **Sync** (`src/lib/sync.ts`, `sync-merge.ts`): each person's attempts, review cards, mocks,
  drafts, past-paper marks and preferences (theme, answer boxes, paper, exam dates, daily goal) are
  merged across devices on start, after practising, when back online and when leaving the app;
  handwriting stays on the device it was drawn on. Signing in on a device brings across what was
  practised there before (as a guest or with a device login of the same username).
- **Admin**: make logins with just a name and username — each person chooses their own password the
  first time they sign in (no passwords to pass on; until then, anyone who knew the username could
  claim it, so admins see who hasn't); reset (back to "choose a password"), share admin, switch off,
  remove; move device logins online with the same usernames. The setup script makes the owner's
  admin login the same way.
- **Study group** (`#/group`): this week's leaderboard and set work — an admin turns any mock or
  timed set into work for everyone (with a due date); results are handed in automatically and
  update when self-marking changes them.
- **Daily goal and streak** on the home page (goal in Settings, synced).
- **Setup**: `supabase/setup.sh` / `Set up online logins.command` (tested end to end against
  stand-ins); a daily keep-alive workflow. Until it is run, logins stay on each device.
- **Tests**: the migration's security rules run in real Postgres (PGlite); the admin function's
  handler; sync between two devices; online logins end to end in the browser against a pretend
  Supabase that runs the real admin handler.

## Phase 9 — Top-tier study tools ✅ (24–25 Oct 2026)

- **Formula booklet**: the whole exam booklet in one tab (with the tables), "Not in the booklet"
  (the specification's Appendix 1), a guide to mark schemes, and a booklet pop-up on every question
  and mock paper.
- **Self-marking** (`SchemePanel`, `src/lib/self-mark.ts`): the answer, what each mark is for,
  accuracy marks tied to their method mark, the final mark left to the checker, a running total.
  Proofs and explanations can now be self-marked in full.
- **Today's plan**, **mistake notebook** (`#/mistakes`, notes synced), **step by step**,
  **search** (/ or Ctrl K),
  **grades over time** and **badges** (Progress), **sitting a real past paper** with a clock and
  time per question (`#/sit/<paper>`).
- **Study group**: set work by topic, the topics the group finds hardest, a weekly target
  (`group_target` table), due-soon reminders in the app, "beat my score" challenge links.
- **Accessibility**: text size, Atkinson Hyperlegible (bundled, offline), read aloud with the
  device's voices (maths spoken via `tex-speech`).
- **Large data set explorer** (`#/data`): reads the user's own copy of Pearson's spreadsheet on the
  device (SheetJS, loaded lazily) — summaries the Edexcel way, box plots, scatter with PMCC and
  regression, random and systematic samples. The data itself isn't bundled.
- **Graph plotter** (`#/graphs`): up to three functions, sliders for other letters, roots,
  turning points and crossings.
- **More questions**: long exam-style questions (binomial, cubic curves, friction with connected
  particles, a rough slope there and back) and 17 "show that"/explain questions in Mechanics and
  Statistics.
- **Nightly backups**: `Turn on nightly backups.command` (launchd, 2:30am, into
  `~/Maths Practice backups`, latest 30 kept; the secret key lives in the login keychain).
- **Fix**: a finished question no longer re-saves every half second.

## Phase 10 — Learn: topics you want to learn or need help with ✅ (25 Oct 2026)

- Adaptive difficulty and phone reminders were taken out (the reminders' table, function, secrets
  and workflow too — no device had them on).
- **Mark topics** "I need help with this" / "I want to learn this" on a chapter, from a question you
  got wrong, or from the Learn page (`src/lib/topics.ts`, synced and in backups).
- **Learn** (`#/learn`, `#/learn/<chapter>`): revision notes for all 45 chapters (key ideas, results to
  know, a worked example revealed a step at a time, where marks go, exam tips — `src/content/notes`),
  87 videos from A level channels (each id checked with YouTube's oEmbed; they load from
  youtube-nocookie.com only when played — `src/content/videos.ts`), a practice path from the
  easiest question type up, a 15-mark topic test, real past-paper questions on the topic, and your own
  notes and links (YouTube links play on the page).
- Today's plan starts with a topic you asked for help with; admins see who asked for help on what in
  the group's "hardest topics" report.

## Phase 11 — Admin-only group, check-ins, confidence, reports ✅ (26 Oct 2026)

- **Study group and leaderboard are admin-only**, enforced by the database
  (`20261028000000_group_admin_only.sql`): members read only their own profile, stats and set-work
  results. Members get a "Set work" page with their own work and their own progress towards the
  weekly target.
- **Check-ins**: "I’ve learnt it" on a marked topic starts three short checks (about 10 marks of the
  topic’s easier questions) after 3, 7 and 21 days (`#/checkin/<chapter>`), in today’s plan and on
  the Learn pages; a weak check-in offers to mark the topic "need help" again.
- **Confidence vs reality** (`#/confidence`): rate each topic, see it next to your marks, and the
  topics you feel sure about but drop marks on come first.
- **Progress reports** (`#/report/<id>`, `#/report/all`, admins): totals, predicted grade, topics,
  help requests, past papers, mocks and recent questions, one person per printed page.

## Phase 12 — Easier to add people ✅ (28 Oct 2026)

- **Invite links** (Manage logins › Invite people): a link (and QR code) for up to N people, lasting
  1–30 days, stoppable any time. Whoever opens it (`#/invite/<code>`) makes their own login — name,
  username, password — never an admin. `invites` table readable only by the admin function; places
  are taken atomically (`take_invite`).
- **Several logins at once**: paste names, one per line; usernames are suggested (first name, made
  unique), and each person gets a message to send.
- **Personal sign-in links** in every login message (`#/account?u=<username>`): they go straight to
  choosing their password.

## Phase 13 — Speed rounds, A* stretch, save for later ✅ (28 Oct 2026)

- **Speed rounds** (`#/speed`): 10 quick one-step questions in 5 minutes — Pure, Statistics,
  Mechanics or mixed — marked as you answer (Enter checks, Enter again moves on), with the answer and
  one line of working when you're wrong. 31 kinds of question made fresh from a seed
  (`src/lib/speed.ts`); personal best per kind of round (score, then time) in
  `src/lib/speed-records.ts`, synced with your login. `?area=…&seed=…` repeats a round exactly.
- **A* stretch problems** (`#/stretch`, tag `stretch`): six new difficulty-5 questions that join
  topics — tangent to a cubic meeting it again and the area between; a binomial estimate of an
  integral and its percentage error; R cos(θ − α) with the greatest value of a reciprocal and an
  equation; a stationary point found by Newton–Raphson; a normal probability feeding a binomial
  model then an inverse-normal design; the speed needed to hit a target. Every seed is verified like
  the rest of the bank. The page also lists the other top-difficulty exam questions.
- **Save for later**: a star on every question (and in set reviews) saves that exact question to
  `#/saved`, with your last score, "try it again" and practising questions like them. Synced a
  question at a time; taking one off syncs too.
- Fix: the answer box keeps the focus when the maths keyboard finishes loading.

## Phase 14 — iolomaths.co.uk ✅ (28 Oct 2026)

- The app is at **https://iolomaths.co.uk** (domain from Wix: A record → GitHub Pages
  185.199.108.153, `www` CNAME → iolom.github.io). CI builds it a second time with `SITE_BASE=/` and
  pushes it to **IoloM/iolomaths-site** (deploy key in the `SITE_DEPLOY_KEY` secret), whose Pages
  has the custom domain.
- The old address keeps working, so offline copies there still update. Once the new address is up
  it shows "Maths Practice has moved": one button opens the new address and hands over everything
  saved on that device (every database and `mp.*` setting, by postMessage between exactly those two
  origins, merged without overwriting — `src/lib/move.ts`, `#/move`). After that, that device's old
  address forwards straight to the new one.
- Supabase `ALLOWED_ORIGINS` includes the new address (and `www`).

## Phase 15 — Bicen Maths videos, invite links by name ✅ (29 Oct 2026)

- **Learn uses Bicen Maths** (youtube.com/@BicenMaths): every topic starts with Mr Bicen's chapter
  summary ("Start here"), then **section by section**: his lessons (467 in all, from the per-chapter
  playlists) under the textbook section they teach, worked out from the exercise in each title
  ("P1 Ex2C") and checked chapter by chapter; mixed-exercise and exam-question videos go under
  "Exam questions and extras". Each section links to practice on just that section. All 510 ids
  were checked with YouTube's oEmbed (exist, embeddable, Bicen Maths). `src/content/videos.ts`.
- **Watched ticks**: playing a video ticks it (or tick it yourself); progress shows on the topic,
  the Learn list and your help/learn topics. Saved in your topic marks, so it syncs.
- **Invite links ask for first and last name**; the username is made for you: first name + surname
  initial (Iolo Mottershead → IoloM), with 2, 3… if it's taken. Shown on a welcome page
  (`#/welcome`) after joining. Adding people yourself suggests usernames the same way.
- **Usernames keep their capitals** for showing, but signing in ignores case (the sign-in address is
  always lower case) and they're unique ignoring case (`profiles.username_key`, migration
  `20261030000000_username_case.sql`).

## Phase 16 — AS past papers ✅ (31 Oct 2026)

- **Every AS (8MA0) paper** is on the Past papers page next to the A level ones: June 2018 – June
  2025, including October 2020 and 2021 — 23 papers (Paper 1 Pure; Paper 2 Statistics and
  Mechanics, a single paper in 2018 and two sections from 2019). Each is indexed question by question
  like the A level papers (marks, our own one-line topic, matching practice), with links to
  Pearson's question paper and mark scheme. A **Level** filter shows A level, AS or both.
- **AS grades** use Pearson's AS boundaries (out of 160, A–E): June 2024–2026 from Pearson's GCE
  grade-boundary documents, latest for older papers. AS papers don't count towards the predicted A
  level grade or the grades-over-time chart (they'd be measured against A level boundaries).
- **Exam mode** gives AS papers their own time: 2 hours for Paper 1, 1 hour 15 for Paper 2 (so 38
  minutes for each section on its own).

## Phase 17 — Longer questions, AS mode, older boundaries ✅ (11 Nov 2026)

- **22 new question types** (374 in all, 67,669 verified questions):
  - long multi-part exam-style questions (9–11 marks) on the most-examined topics: factor theorem
    with a cubic inequality, binomial with an unknown, trig equation then a transformed version,
    modulus graph with a line and an inequality, discrete distribution then a binomial, velocity
    as a quadratic in t, car and trailer with the tow bar breaking;
  - more variety where real papers ask a lot but the app had one type: factor theorem (+3),
    discrete distributions (+2), lines and circles (+2), modulus (+1);
  - types real papers ask that were missing: inequalities for a region between a line and a curve,
    the gradient function from a sketch, p-values and the acceptance region;
  - 6 "find the error" questions (logs, inequalities, differentiation, integration, binomial, tan).
- **Mocks look like real papers**: about 40% of the marks on questions worth 8 or more
  (`fillToMarks`, `LONG_SHARE`), so about 18–21 questions per 100 marks instead of 23+.
- **AS mode** (Settings → Your course, synced with your other preferences): Topics, Learn and
  Confidence show Year 1 only; mixed practice, today's set, timed sets and speed rounds stay in
  Year 1; AS mock papers (AS Paper 1: 100 marks, 2 hours; AS Paper 2: Statistics 30 + Mechanics 30,
  1 hour 15); AS exam dates; past papers open on AS; a predicted AS grade from AS mocks and AS past
  papers on 8MA0 boundaries (June 2023–2026). Mock records now carry their paper id (`paper`).
- **Every past paper is graded on its own year**: Pearson's GCE grade boundaries for June 2018,
  June 2019, October 2020, November 2021 (the October 2021 papers), June 2022 and June 2023, for
  A level and AS. Predictions still use June 2023 onwards.
- **The move from the old address was tested live** (fresh browser, saved test progress): every
  answer, setting and preference came across to iolomaths.co.uk and the old address then forwards.
  Guests (not signed in) have nothing saved, so there is nothing to move for them.

## Phase 18 — Polish: ten improvements ✅ (13 Nov 2026)

- **Home page in sections** (Practise · Exams and challenges · Progress and tools) instead of one
  long grid of tiles; tiles lift slightly on hover; the title follows the course (AS or A level).
- **Your week** on the home page: questions, share of marks (up or down on last week), minutes
  practised, and this week's best and weakest topics (`src/lib/week.ts`).
- **Progress rings** on the Topics page: each chapter's mastery as a red/amber/green ring with
  the percentage, instead of a text badge.
- **Plurals**: "1 question type", not "1 question types" (`plural` in `components/bits.tsx`).
- **Full marks** gets a small celebration ("Full marks, no hints!"), still when reduced motion
  is on, just without the animation.
- **Light and dark mode** checked on the new pieces; ring, timer and badge colours use the theme
  tokens.
- **A timer on each practice question**: time so far against the exam aim (it turns amber when
  you go over, pauses when you switch away, and shows how long it took once marked).
- **Keyboard shortcuts** in practice: H for a hint, N for the next question once marked,
  ? for the list (Enter already checks an answer; / searches). Hidden on touch screens.
- **Session summary**: a running total while you practise ("This session: 5 questions · 18/24
  marks · 21 min") and a summary at the end with the questions worth another go.
- **Printable progress report**: Progress → "Print or save as PDF", with your name, the date and
  the course at the top; cards don't split across pages.

## Phase 19 — Mr Astbury's booklet ✅ (14 Nov 2026)

- **`#/booklet`**: Mr Astbury's *A Level Exam Qs Series – Pure* (version 3, 430 pages, 48 sections,
  250 questions) worked through in the app, chapter by chapter. Each question shows its page from
  the booklet (the ruled writing space trimmed off), with a box for your answer and the usual
  handwriting / typed working area, saved as you go; "Mark as done"; and the matching page of the
  *Full Worked Solutions* (146 pages) to check against, with "Right / Partly right / Not right
  yet" and your mark out of the question's total.
- **Record for Mr Astbury** (`#/booklet/record`): pick chapters, then print or save as a PDF: a
  table of chapters (questions done, when finished, marks checked), then each question you did
  with the question, your answer, typed working and handwriting.
- **The PDFs are the student's own copy**, loaded once per device and kept in that device's own
  IndexedDB database (`mp-files`, `lib/booklet-files.ts`): never uploaded, synced or put on the
  public site. The app only knows where each question and solution is
  (`src/content/astbury.ts`: pages, marks, source paper), and checks the page counts match.
- Your work (`astburyWork` in the settings store, `lib/booklet.ts`) is in backups and syncs to
  your other devices like the rest of your progress, without the handwriting.
- pdf.js (`pdfjs-dist` 6.3.289, legacy build) draws the pages, loaded only on these pages; its
  worker is cached for offline use (`.mjs` added to the offline cache).

## Phase 20 — Booklet questions marked and counted like the rest ✅ (14 Nov 2026)

- Each booklet question now has its **parts and marks** (from the worked solutions, e.g. (a) [3],
  (b) [3]; 200 with parts, 47 single-part, 3 adapted questions without published marks): an
  answer box per part, then **"Mark my answers"** shows the worked solution and a row of mark
  buttons for each part (0 to that part's marks) and "Full marks". Change any mark later to add
  method marks you missed; the total, a full-marks badge and "Counted in your progress" show.
- **Marks count like any other question**: once every part has a mark, it is recorded as an
  attempt (`mode: 'booklet'`, id `astbury:<question>`) in the matching textbook chapter and app
  topic (`family` per section in `content/astbury.ts`). So it counts towards questions attempted
  and % of marks, chapter and spec-point mastery (Topics rings, at 80% weight, as for every
  self-marked question), spaced review (the topic's review card), today's goal, streaks, your week,
  badges and the group report. Changing a mark updates that attempt rather than adding another.
- Recent questions and the mistake notebook link back to the booklet question
  (`lib/question-link.ts`); "put mistakes right" practises the app's own questions.
- The app can't check the booklet's answers itself: its final answers are printed maths, and
  reading them out of the PDF scrambles fractions and powers. So, like the app's proof questions,
  you mark them against the worked solution.

## Phase 21 — The booklet comes with your login ✅ (14 Nov 2026)

- Mr Astbury gave his booklet for the site, so the booklet and its worked solutions are now on
  it: in a private Supabase storage bucket (`booklets`, migration
  `20261114000000_booklets.sql`) that **only signed-in people can read** (not public: the site and
  its code are open to anyone). Uploaded with the admin key from this Mac.
- Signed in, the booklet page downloads both PDFs the first time on a device (26 MB + 1 MB) and
  keeps them there; no file to choose. Not signed in, it says to sign in, or you can still choose
  your own copy. `src/lib/booklet-cloud.ts`; tested against the pretend Supabase with stand-in
  PDFs (`blankPdf` in `e2e/fake-supabase.ts`).

## Phase 22 — Write on the booklet's own pages, and a PDF of the chapter ✅ (14 Nov 2026)

- Each booklet question now shows its **whole pages** (the question and its ruled lines, not
  trimmed), and you **write your working on them**: pen, highlighter, rubber, a hand to scroll with
  a finger, four inks, three pen sizes, zoom (fit, 150%, 200%), undo/redo across the pages (⌘Z),
  and "Pencil only" for an Apple Pencil. `src/working/BookletInk.tsx`; the drawing canvas
  (`working/Canvas.tsx`) now takes `units`, so strokes are kept in the page's own points and stay
  on the same lines at any size or zoom.
- The ink is saved page by page in the settings store (`astburyInk:<page>`,
  `lib/booklet-ink.ts`), so backups include it; like all handwriting it isn't synced. A question
  with writing on it shows as started (`inked` on its record).
- Below the pages: a **final answer box per part**, then marking against the worked solution as
  before. The old working area is still there, folded away, as extra room (blank paper or typed).
- **PDF of the chapter with your working** (chapter page, and the record page for several
  chapters): the chapter's real booklet pages (copied with pdf-lib, so the questions stay sharp)
  with your ink drawn on as vector shapes where you wrote it, a line along the bottom of each
  question with your final answers, marks and when you did it, and a front page with the record
  (who, when, each question's answers, marks and date). Made on the device, nothing uploaded
  (`lib/booklet-pdf.ts`); on a computer it downloads, on a phone or iPad Save or Share. About
  0.5 MB a chapter.
- The record page shows a question's pages with the writing on them too.
- Tests: `tests/booklet-pdf.test.ts` (pages, ink placement, answers line, file name) and an e2e
  test that writes on the page with the mouse, undoes and redoes, uses the hand, reloads, then
  makes the PDF and checks its pages and ink (desktop, phone and tablet).

## Phase 23 — A better pen (Apple Pencil especially) ✅ (24 Nov 2026)

- **Even ink**: the pen is the same thickness however hard you press (a smooth line through
  the points, round ends), on screen, on the record page and in the PDF. Pressure is optional
  (Pen settings → "Pressure changes the thickness", a brush pen drawn with perfect-freehand).
- **Straightening**: hold the pen still at the end of a line or shape (about half a second) and
  it snaps: a straight line (its end then follows the pen until you lift, snapping level,
  upright or 45°), a circle or ellipse, a triangle, a rectangle, another polygon, or a few
  straight lines joined at corners. Long lines that are nearly straight come out straight by
  themselves (on by default). Handwriting is left alone. `src/working/shapes.ts`.
- **Neaten my handwriting** (optional): smooths the wobble out of each stroke as you write.
  The lasso can also neaten, or **level** a slanted line of writing.
- **Shapes**: line, arrow, rectangle, circle/ellipse, triangle, axes (press at the origin and
  drag) and axes for one quadrant; dashed lines for asymptotes.
- **Lasso**: loop round writing to move it, resize it from the corner dot, or neaten, level,
  recolour, copy or delete it (Delete key and Esc work too).
- **Colours**: the four you use most in the toolbar, a palette of ten, any colour, and separate
  highlighter colours. **Thickness**: four sizes and a slider.
- **Rubber**: whole strokes, or only the part it touches (cuts strokes).
- **Apple Pencil**: the first time it touches the page, "Pencil only" turns on by itself (the
  Pencil writes, fingers scroll); with it on, a two-finger tap undoes and a three-finger tap
  redoes. A hover dot shows where an iPad Pro's Pencil will land. Writing stays quick on a full
  page (finished strokes are drawn once into their own layer).
- One toolbar for the working area and the booklet (`src/working/InkToolbar.tsx`), with panels
  that open under it (so they work on a phone). Choices are kept on the device (`settings.ink`).
- Tests: `tests/ink-shapes.test.ts` (recognising lines and shapes from wobbly drawings and
  leaving handwriting alone, straightening, neatening, levelling, the lasso, the part rubber,
  drawing), the PDF test for even lines and dashes, and an e2e test that snaps a line, draws a
  purple rectangle, lassoes and deletes it, undoes, cuts a line with the part rubber and checks
  the choices are kept.


## Phase 24 — Tables in questions fixed ✅ (3 Dec 2026)

- **Found broken**: the 9 questions with Markdown tables (trapezium rule ×2, frequency table,
  grouped data ×2, histograms ×2, PMCC, the exponential model) showed raw `| x | 0 | 1 |…|---|`
  text instead of a table. Two causes: their text used `md\`…\n\n…\`` (String.raw keeps a written
  `\n` as a backslash and an n), and the question text was drawn inline, which turns every line
  break into a space, so a table there could never show. The 4 tables drawn as LaTeX arrays
  (two-way table, probability distribution, stratified sample, speed–time data) were cut off on a
  phone, and the probability distribution sat inside a sentence.
- **Now**: every question table is made with `table()` (engine/templates/helpers.ts): a real HTML
  table on its own line, labels down the first column as row headers (as on exam papers; a two-way
  table has headers both ways), shaded labels, a ruled grid. The question number hangs to the left
  of block-laid-out question text (`QuestionStem`, used on the question page, sets, review and
  printing). The renderer finds a table even with no blank line round it and skips empty blocks.
- **On a phone** (`lib/fit-tables.ts`): a sideways table too wide for the space turns upright
  (labels across the top, values down the page); a two-way table that's still too wide scrolls
  sideways with its far edge faded. Re-checked when the screen turns and once fonts load. Printing
  always shows tables across, in full.
- Histogram tables use the context's own heading and letter ("Gust (knots)", 10 ⩽ g < 25), and so
  do their part questions. Header cells with maths have a spoken name (so a screen reader announces
  "P(X = x)", not nothing); read aloud, a table is read row by row.
- **Checks**: the question validator (every question, 200 versions) now fails on a written `\n`
  or a table drawn as a LaTeX array; `tests/tables.test.ts` (rendering, two-way tables, every
  table question shows a table, no other question has an undrawn one, speech) and
  `e2e/tables.spec.ts` (real tables, upright only when needed, nothing spills off the page, axe).

## Phase 25 — "root" read as a square root, and "my answer is right" ✅ (7 Dec 2026)

- A student typed 1 ± root(6)/3 for 3x² − 6x + 1 = 0 (answer 1 ± ⅓√6) and was marked wrong: the
  answer reader took "root" as the letters r·o·o·t. It now reads `root` (any case, with or without
  a bracket or space) as a square root, like `sqrt` and `√`. (A typing shortcut that turns "root"
  into √ was tried and left out: the maths keyboard then keeps you inside the root, so root(6)/3
  would become √(6/3).)
- The final answer mark could only come from the checker, so a right answer the checker missed
  was stuck below full marks. The mark scheme now has **"My final answer is right"** when the
  checker gave less than full marks for an answer you gave: it unlocks the final answer mark and
  ticks every line (untick what your working doesn't show; marks that rely on an unticked one go
  too). Kept with the attempt (`self.claimed`) and counted like any self-mark; on the question page
  and when reviewing a set or exam. Not offered for multiple-choice parts (nothing to miss there).
- Tests: `tests/root-and-claim.test.ts` and `e2e/marking-fixes.spec.ts` (the student's exact
  keystrokes in the maths keyboard; claiming, unticking and taking it back).
- Past answers the old checker turned down are re-checked once on each device
  (`progress/remark.ts`, run shortly after start): only answers that used "root" and weren't
  given full marks, and only ever raising a mark. When devices merge, the copy with more marks now
  wins if self-marking is equal, so the re-checked copy spreads.

## Phase 26 — Every written sum checked ✅ (8 Dec 2026)

- Reported: a probability question's mark scheme read "M1 P(A ∩ B) = 0.8 × 0.1, A1 0.82", as if
  0.8 × 0.1 = 0.82. The answer (P(A ∪ B) = 0.8 + 0.1 − 0.08 = 0.82) was right; the scheme skipped the
  step. Now M1 is P(A ∪ B) = 0.8 + 0.1 − 0.8 × 0.1, the solution works out P(A ∩ B) = 0.08 first, and
  the question's answers are in decimals throughout (they were fractions like 41/50).
- New checker (`engine/templates/arithmetic.ts`), run by the question validator on every question
  (200 versions each, in the tests and when the bank is built):
  - any written sum of numbers ("a × b = c") is worked out and must be true, allowing for the
    rounding shown (decimal places, 3 s.f., numbers rounded on the way);
  - a sum you can check by hand (+ − × ÷ of the numbers shown) must come out from those numbers to
    within one in its last figure;
  - a mark-scheme step that reads as a false sum with the next line fails;
  - a negative number to a power must be bracketed (−20² is −400).
  "Find the error" questions are skipped (they show wrong working on purpose).
- Found and fixed across all 67,850 banked versions: the reported scheme (every version);
  unbracketed negative squares in 6 question types (vectors, forces, statistics, projectiles: now
  `powTex`); and 18 question types whose working rounded a value and then used the unrounded one
  (binomial tails, friction, tensions, projectile ranges, quartiles, inverse normal…): working now
  keeps one or two more figures than the answer (`d5`, `fmtSF(…, 5)`).
- Tests: `tests/arithmetic.test.ts`.

## Phase 27 — Daily summary ✅ (9 Dec 2026)

- New page `#/summary` ("Daily summary"), opened from a button at the top of Progress, from the
  practice session summary and from a mock/timed set's results. Opening it is asking for a summary:
  it makes one covering what you did **since your last summary** (the first one covers today) and
  saves it. If nothing is new since the last one, it shows that one again rather than saving an
  empty one.
- Plain text, ready to paste into a planner: date and time; time practised and questions (since the
  last summary, and this week from Monday); topics practised with questions and %; accuracy (since
  the last summary, this week, overall); predicted grade with its trend (against your last summary
  if a paper was finished since, otherwise against before your latest paper); the 3 weakest chapters
  (2+ questions, with the weakest spec point when a chapter covers several); one suggested focus for
  next session (`focusTopic` from the plan) with a link that opens practice on it.
- "Copy summary" (clipboard, with a fallback for browsers that block it) on the new one and on every
  past one. Past summaries are kept as written in a scrollable list (newest first, last 300), stored
  in the `summaries` setting and synced with your account (`lib/summary-records.ts`, merged by id), so
  "since your last summary" means the same on every device.
- Time practised counts a question left open for hours as at most 10 minutes a mark.
- Tests: `tests/daily-summary.test.ts`, `e2e/summary.spec.ts` (with an accessibility check).

## Phase 28 — Copy summary in the planner's format ✅ (12 Dec 2026)

- "Copy summary" button on Progress, at the end of a practice session and on a mock/timed set's
  results. It copies `IOLO MATHS SUMMARY v1` and nothing else: date, session and week minutes,
  predicted grade (up/down/flat), one line per chapter practised, the two weakest chapters, `END`.
  The layout and chapter names are read by the revision planner, so they're fixed
  (`lib/planner-summary.ts`, held by `tests/planner-summary.test.ts`).
- A session is everything since the last copy (the first one covers today), on any device
  (`lib/planner-copy.ts`, synced). Copying again with nothing new gives the same text again.
  The daily summary is unchanged and keeps its own place.
- With no mock or past paper marked yet the grade is `none (flat)`; with no chapter at 2+ questions
  the weakest is `none`. The planner's list stops at Pure Year 2 chapter 8, so practising chapters
  9 to 12 gives Differentiation, Numerical methods, Integration and Vectors, tagged (Y2).
- The text is worked out before the copy with nothing awaited in between, because iPhones only allow
  a copy straight from the tap.

## Phase 29 — 59 more questions in the eight hardest chapters ✅ (13 Dec 2026)

- Additions only: the rebuilt bank has every earlier entry unchanged. 57 generated question types and
  2 explain-and-prove ones, in new files beside the old ones (431 types, 78,275 verified questions):

  | Chapter | Before | Added | Now |
  |---|---|---|---|
  | Further kinematics (SM2.8) | 3 | 12 | 15 |
  | Trigonometric functions (P2.6) | 5 | 10 | 15 |
  | Parametric equations (P2.8) | 7 | 8 | 15 |
  | Applications of forces (SM2.7) | 8 | 7 | 15 |
  | Moments (SM2.4) | 8 | 6 | 14 |
  | Correlation (SM1.4) | 8 | 6 | 14 |
  | Regression and correlation (SM2.1) | 9 | 5 | 14 |
  | Binomial expansion (P2.4) | 9 | 5 | 14 |

- Each one checks its own answers a second way (for example, critical values of r against the density
  of r, series against the function near 0, forces against a full balance of vectors) for 200 versions.
- New diagrams: beams and planks, ladder, scatter diagrams (`shared/scatter.ts`), a wedge with two
  particles. The older shared mechanics drawings are unchanged; the new questions give them a larger
  frame so long labels aren't cut off.
- A critical region for r is asked for as r < −c or r > c, and < or ≤ is accepted.

## Phase 30 — Work through everything ✅ (13 Dec 2026)

- A button at the top of Home (also on Topics and in search) that goes through all 431 question types
  in textbook order: chapter, then section, then easiest first. Full marks: the next type. Less than
  full marks: one more of the same type with new numbers, then on to the next whatever the mark.
- Full marks means the marks you end with, so marks you give yourself and "my answer is right" count.
  Giving up never does. The 183 explain-and-prove questions have one version each, so they're left out.
- Skip leaves a type for the end. "All chapters" shows what's done in each and lets you carry on from
  any of them; what you haven't done before it comes round again afterwards. AS mode keeps to Year 1.
- Where you are is worked out from the answers themselves (attempts carry the round's set id,
  `lib/run-through.ts`), so it can't drift between devices. A small synced record (`lib/run-record.ts`)
  keeps the question on screen, the skips and the chosen chapter. Starting again begins a new round.
- Tests: `tests/run-through.test.ts`, `e2e/run-through.spec.ts`, and the page is in the accessibility checks.

## Phase 31 — Quality pass over everything ✅ (14 Dec 2026)

- **Phones**: every page and all 614 questions were opened at 375px and 320px wide and measured. Off
  the side of the screen were the "show the model answer" button (74 questions), coordinate boxes (46),
  long chapter names (14) and the hypothesis-test form (10); nothing is now. Question tools are one row of icons, the
  empty answer box is shorter, the mark-scheme column is narrower, "Ready to work offline" no longer
  covers the menu. `e2e/fits.spec.ts` keeps it that way.
- **Diagrams**: `engine/core/labels.ts` runs on every diagram as it is drawn. It slides a label off a
  line or another label and widens the picture if one would be cut off. Over 8,400 diagrams, about half
  had a label touching something; now 4 do. Axis numbers that would touch are spread apart.
  Histograms and box plots have graph-paper lines. Circles are always round.
- **Notation**: `engine/templates/notation.ts` runs on every question: 1x → x, + −3t → − 3t, + 0x
  dropped, e¹ → e, a minus sign rather than a hyphen. Every changed line was worked out before and after
  (2,605 of them) and none changed value. `validateInstance` now reports what it can't tidy.
- **Existing questions changed** (the answers are still checked the same way): "Reading frequencies from a
  histogram" has bars that end on a gridline; "Comparing distributions with box plots" uses gusts in
  knots instead of "°C × 2"; the exam-style circle question calls the centre A, as C was both the
  circle and its centre; long decimals in solutions are fractions; a few words and hints.
- **Work through everything**: time left in the chapter, a line when a chapter is finished, undo for a
  skip, full marks per chapter, and at the end one more go at each type without full marks.
- A unit stays on the same line as its number, and a letter with its full stop.
- The end of a page now scrolls clear of the phone menu (an older fault: the rule that left room for it was
  overridden by a later one), and "Ready to work offline" goes by itself after 5 seconds so it can't sit over a
  button. `tests/styles.test.ts` fails if a phone style is ever overridden like that again.
- **Work through everything looks at what you've already done** (asked for 14 Dec): a question type you've had
  full marks on anywhere in the app, at any time, is left out and counts as done. One you've only dropped marks
  on still comes up. Starting again sets that aside (`since` in the saved run) and gives you every type.

## Phase 32 — Question times count work on paper ✅ (14 Dec 2026)

- The timer only ran while the page was in front, so a question done on paper with the tab idle looked like a
  few seconds. `lib/question-clock.ts` counts everything from opening a question to finishing it, and survives
  the phone throwing the page away. One untouched stretch counts for at most 4 minutes a mark (and at least
  15 minutes), since nothing can tell paper from dinner. Same clock in Mr Astbury's booklet.
- Tap "took 12:40" on a finished question to put the time right.
- Earlier answers have when they were opened and finished, so their times are put right as they're read
  (`spentMs`), by the same rule. Nothing saved is rewritten. A question whose page was reloaded can't be.
- Found on the way: ticking marks after finishing also moved the saved time and finish time. The finish time
  was how two devices' copies were matched, so a question self-marked after it had been saved online came back
  as a second go. Both are now fixed when you finish, goes are matched by when they were opened, and copies
  already saved are read as one (`storage/goes.ts`). The last change to a go wins between devices.

## Phase 33 — Work through everything is a quick check ✅ (15 Dec 2026)

- It asked one of all 431 question types, plus a second go after a dropped mark, so it felt like the same
  skill over and over. Now it asks one question for each skill and finds out what you don't know; practising
  is separate. This replaces the second go and the go-back at the end (Phases 30 and 31).
- `content/skills.ts` groups the question types that test the same skill: 431 types, 202 skills, under half
  the time. The first type in a group is the one asked. Long exam-style and A* stretch questions are never
  asked, but full marks on one counts. A type in no group is its own skill. New question types: add them to a
  group if they test a skill that's already there.
- A skill is known after full marks, anywhere in the app, on any of its types at least as hard as the one
  asked. An easier one isn't enough.
- Less than full marks in the check puts the skill on **What to practise**: on the page, at the end, and
  linked from Home. Practise opens just that skill's questions, and full marks takes it off the list.
- A check already under way carries over: its answers are read by skill instead of by type.

## Phase 34 — Sets and unions are read however they're written ✅ (16 Dec 2026)

- `{x < 3} U {x > 8}` was refused with "Unexpected {". Now every answer that is a set of values takes
  inequalities, intervals or set notation: `{x : x < 3}`, `{x | x < 3}`, `{x ∈ ℝ : …}`, `{x < 3}`, a typed U for
  ∪, "union", R for ℝ, (−∞, 3) ∪ (8, ∞), ℝ∖{2}, (x < 3) or (x > 8), and {0, 1, 2} for critical regions.
  `parseSet` in `marking/parse.ts`; other answer types are read as before.
- "x ∈ ℝ, x < 3" and "x > 3, x < 8" mean "and". They were read as "or" and marked wrong.
- Questions that ask for set notation take intervals for full marks. `{x < 3}` gets them too, with a tip to
  start with "x :" in the exam. Plain inequalities still lose the mark.
- Critical regions know n (`max` on the answer), so 9 ⩽ X ⩽ 20 is the same as X ⩾ 9.
- The maths box was part of the trouble (`answers/brackets.ts`): the space bar jumped out of a bracket still
  being typed, and a } after a fraction or root was added twice. Fixed in every maths box. In set answers a
  typed U shows as ∪, and <, ∪ or a comma after a fraction comes out of it.
- A row of buttons under these answers: ⩽ ⩾ or ∪ ∞ {x : }. Both kinds of answer box, at the cursor.
- Past answers turned down for this are re-marked once on each device (`progress/remark.ts`); marks only go up.
- `tests/set-notation.test.ts` writes the right answer to every such question in every form, and wrong sets
  the same ways. `e2e/set-notation.spec.ts` types into the real maths box, which the other tests don't.

## Phase 35 — The maths box takes answers typed the plain way ✅ (24 Dec 2026)

- Every right answer in the bank (1,575, three of each question) was typed key by key into the real maths box,
  the way a student types it into the plain box: `3/4x`, `sqrt(3)/2`, `e^x(x+1)`, `log_2(8)`. 123 were turned
  down. MathLive kept the cursor in whatever it made last, so `3/4x` became 3/(4x), `1/x+2` became 1/(x+2),
  `sqrt(3)/2` became √(3/2), `e^x(x+1)` and `cos^5(x)` put the bracket in the power, and `2^x3` the 3.
- `answers/typing.ts` (was `brackets.ts`) moves the cursor out first, so the maths box reads the keys as the
  plain box does. Only for a fraction made by typing /: the keypad's fraction button still makes boxes to fill.
- `log_2(8)` couldn't be read at all from the maths box: MathLive writes `\log_{_2}`. The marker reads it now,
  and past answers turned down for it are re-marked once (`remarked:log-base`).
- After the fix all 1,575 are accepted, and 73 awkward strings (`1/(2x)`, `2/(x+1)+3`, `x^(3/2)/3`, …) mean the
  same in both boxes. `tests/maths-box.test.ts` and `e2e/typing.spec.ts` keep it that way.

## Phase 36 — Every common mistake gets its own feedback ✅ (24 Dec 2026)

- Questions list the usual wrong answers, each with its own feedback ("You have differentiated instead of
  integrating"). All 1,253 of them (three of each question) were typed in and marked. None was marked right and
  none got another one's feedback, but two faults turned up:
  - Differentiating instead of integrating, then adding + c out of habit, got plain "Not correct". The
    feedback now comes either way (`commonErrorFor` in `marking/mark.ts`).
  - Two trig parts sometimes listed an empty wrong answer (no calculator value in range). They now leave it out.
- `tests/common-errors.test.ts` checks every listed wrong answer in the bank is caught as itself.

## Phase 37 — Extra figures, the accuracy asked for, tidier working ✅ (24 Dec 2026)

- An answer given to more figures than asked, and rounded right, was marked wrong: 12.35 when 3 s.f. was
  asked for 12.3456… (`awrt` in `marking/accuracy.ts`). It's accepted now, as Edexcel accepts it. Past answers
  turned down for this are re-marked once (`remarked:more-figures`).
- 298 decimal answers don't say in the question how accurate to be. The answer box now says it: "3 s.f.",
  "1 d.p." or "whole number" as a placeholder, and in its name for screen readers (`accuracyShort` in
  `core/format.ts`).
- On a phone, £ could end one line and the amount start the next. A £, $, ( or [ just before some maths now
  stays with it (`lib/markdown.ts`).
- An audit of every question's text found a few slips in the working, now fixed: "y = 6x^1", "\frac{-1}{1}e^x"
  and "e^{\ln 5^1}" when a number was 1, "\frac{4}{2}(4² − 1²)", and a hint completing the square of x² − 0x.
- Every question, its solutions and mark schemes were loaded on a 375-px phone. Nothing runs off the screen.

## Phase 38 — A number with its unit, £, % or 21,000 is still a number ✅ (24 Dec 2026)

- Every decimal answer in the bank was written the usual ways a student adds to it. "61.4 cm", "£61.40",
  "9.8 m s^-1", "≈ 3.2", "12.5%" and "21,000" were all turned down as invalid ("Enter a number — your answer
  contains c, m"). The exam ignores units on a right number, so now does the checker (`marking/undress.ts`):
  - units (m, cm², m/s, m s⁻¹, N, kg, s, years, square units, …), a £ $ € sign, ≈ or "approx" are taken off;
  - 21,000 and 21 000 are one number when one value is wanted (in a list the comma still separates);
  - 25% is read as 25 or as 0.25, whichever the question wants;
  - also the maths box's own forms: `61.4\operatorname{\mathrm{cm}}`, `\frac{61.4m}{s}`, `\pounds`, `\%`.
- A wrong number with a unit is still wrong, and too few figures still loses the accuracy mark. Every right
  answer and every listed common error is marked as before. Past answers turned down only for this are
  re-marked once (`remarked:units`). `tests/undress.test.ts`.

## Phase 39 — f(x) =, dy/dx =, x = 3 in a point box, −15i in the i box ✅ (24 Dec 2026)

- Every expression answer in the bank was written with the left-hand sides students put first. Only "y =" was
  read; "f(x) =", "f'(x) =", "dy/dx =", "d²y/dx² =", "f⁻¹(x) =", "y' =" and a bare "=" were all "Enter a single
  expression". They're taken off now (`dropLhs` in `marking/compare.ts`), plain or as the maths box writes them
  (`f^{\prime}`, `f^{\doubleprime}`, `\differentialD\frac{y}{\differentialD x}`).
- In the maths box f^-1(x) put the (x) in the power, unlike the plain box; a bracket after a power of a minus and
  digits now goes after it, as after digits alone (`answers/typing.ts`).
- Points: "x = −4" in the x box, or the whole point "(−4, 2.5)" typed into one box, were turned down. Vectors:
  "−15i" in the i box, or "−15i + j" in the first box. All read now. Lists were already fine every way
  ("x = 2 or x = 3", "2 and 3", one per box).
- Right answers and listed common errors all mark as before; past answers are re-marked once
  (`remarked:points`, `remarked:lhs`).

## Phase 40 — A minus key on iPhones, and tips for slips ✅ (24 Dec 2026)

- Decimal answer boxes open the number pad on a phone, and the iPhone's has no minus key, so a negative answer
  couldn't be typed there at all (about 1 in 16 decimal answers, plus negative vector parts). On a touch screen
  each number box now has a ± button beside it; the box keeps focus and the keyboard stays up. It's on every
  number box, so it gives nothing away. Fits a 320-px screen.
- "3x2" typed for 3x² is read as 3x × 2. When x^2 would have been right, the checker now says
  "x2 reads as x × 2. For a power, type x^2." and lets you type it again, instead of plain "Not correct".
- "2,5" for 2.5 now gets "Use a decimal point" rather than "Enter a single value".
- Two last hints gave the answer itself (the range of a modulus graph, a probability); they now stop a step short.
- Also checked, nothing to change: a decimal for an exact answer loses the accuracy mark with a clear message,
  rearranged equations are accepted unless the question names a form, and every part has hints.

## Phase 41 — Bug sweep ✅ (25 Dec 2026)

- Nine solutions said "x = x = 2, x = 4" (θ too); now "x = 2, x = 4". Eight questions wrote "84 × 64 × −8"
  with no brackets round the negative; now "× (−8)". The question checker now catches both, so they can't come back.
  Every question passes 600 random versions.
- The Learn page used a React hook after an early return, which can crash it while topics load. Fixed.
- A set or print link with no set in it gave a blank page; it now says the set wasn't found.
- The sign-in screen and a check-in that can't start had no main heading for screen readers.
- One question's self-check (small-angle approximation) failed for one version in 300 although the question was
  right; it now checks closer to θ = 0.
- Checked, nothing wrong: all 31 pages and all 431 questions on an iPhone and on Chrome (no errors), accessibility
  on the pages the tests didn't visit, and React warnings across 127 browser tests.

## Phase 42 — Second sweep ✅ (25 Dec 2026)

- Sets, mock papers and check-ins now give an unusually written answer the same second reading that practice does,
  so an answer accepted in practice is accepted in a set too.
- If the second reader can't load (a bad connection), Check now says what the plain reader made of the answer
  instead of doing nothing.
- Leftovers the maths box sometimes adds (an empty placeholder, \mleft/\mright, \mid for |x|, an upright π) are now
  read. New re-mark key `remarked:leftovers` raises old answers that only lost marks to these.
- Solutions said "y − 1 = −1(x − 2)" and "2x + 1(y + x dy/dx)"; now "−(x − 2)" and "2x + (y + x dy/dx)".
- The chapter page's group of stretch and proof questions had a blank heading; it now says "Across the chapter".
- Checked, nothing wrong: all 510 videos play, all 108 past-paper links open, the accuracy each question asks for
  matches what it marks (599 questions), and 3,625 slightly-wrong answers were all marked wrong.

## Phase 43 — Report a problem, and it gets checked ✅ (1 Jan 2027)

- **Report** on every question (the toolbar, and in the review of a finished set, mock or check-in). It checks
  the marking again straight away with no AI (`lib/problem-check.ts`): for each part that lost marks it shows
  what you typed, what the checker read, the answer, and whether they're equal (with a value of x where they
  differ). It says whether the checker looks right or looks like a fault, then sends the report with the
  question, answers, marks and the device type. Nothing that says who you are unless you're signed in; working
  and drawings are never sent. Ticking "My final answer is right" offers to send it too.
- **Problems page** (`#/problems`, from Settings): report anything else, see your reports, their status and the
  answer. An answered report puts a note on the home page until you've seen it. Reports made offline send by
  themselves later. A crash is reported by itself (once a day per page and error), and the crash screen links
  to the page to say what you were doing.
- Admins see everyone's reports on the same page and can set the status (new, being checked, fixed, not a
  fault, needs more detail) and reply; Settings says how many are new.
- Server: `problem_reports` table (migration `20270101000000`, applied). Anyone may send through
  `report_problem` (20 a day per device, 300 a day in all) and read back the status and reply by the report's
  private token (`report_replies`); only admins can read the table or answer. Nightly backups include it.
- Checking reports: `supabase/reports.sh list | show <id> | recheck | reply <id> <status> "<text>"` (gets the
  secret key itself and never prints it; `show` rebuilds the question and re-marks the answers with the code
  as it is now). A scheduled Claude task, "Maths app: check problem reports", runs every afternoon: it looks
  at each new report, fixes real faults with a test, publishes, and replies.
- **What's new** on Settings (`content/whats-new.ts`): add a short line when a fix or feature goes live.
- Look: a question's tools fit on one row on a phone ("Booklet" on a phone, an icon on the smallest), link
  buttons in the home-page notes kept their own colour (the due-work "Open" button had dark text on teal), the
  start buttons on Exams and Speed rounds have icons, and the guest, due-work and reply notes are labelled
  regions for screen readers.
- Fixed: the plain-box symbol buttons placed the cursor a frame late on slow phones, which made a set-notation
  test fail now and then in CI.
- Checked, nothing wrong: all 614 question pages and 37 other pages on an iPhone (no errors or overflow), and
  every main page on a phone and a desktop in light and dark.

## Phase 44 — Ready for the Pure mock ✅ (2 Jan 2027)

Looked at the site as Iolo uses it (20 free minutes, Work through everything, a missed skill, a wrong answer, a
past paper, progress) and as a first-time friend would, counting taps, with before and after screenshots of every
main page on a phone and a desktop in light and dark. No open problem reports. Speed (home 333 ms, a new question
46 to 252 ms on a 4× slowed phone), offline practice and typing answers key by key (56 of 56 right on an iPhone and
a Mac, 3 question types in each Pure mock chapter) were already fine, so nothing changed there.

- **Mocks and school tests** (`lib/mocks.ts`, `components/Mocks.tsx`, Settings › Mocks and tests): a name, a date
  and the chapters in it (ticked by textbook, with All and None). Synced with the other settings. A link fills it
  in: `#/settings?mock=Pure%20mock&date=2027-01-13&ch=P1,P2.1-7` (the same name again changes that mock rather
  than adding another). Until the day is over:
  - the home page counts down to it first, and says what's in it ("Pure Year 1 and Pure Year 2 chapters 1 to 7");
  - Work through everything checks only its skills, with a switch for everything (`Run.scope`, `runChapters`);
  - the plan's topic to practise is the weakest one in it (from 28 days before), and the weekly timed paper
    says when it is;
  - Topics has a tab for it, weakest chapter first, with "Mix questions from all of it" (`/practice?c=…&from=mock`);
  - Exams has a full and a half practice paper on only its chapters (`mockPaper`, ids `mock-<id>`), which count
    towards the grade like the other mock papers.
- **Home**: one status area (the countdown and Work through), the plan, then smaller tiles in two columns on a
  phone; the old priority list and the long introduction are gone unless you're new. The run card offers
  "Practise the N you missed" once the check is done. The plan's minutes leave out the weekly paper.
- **Reviews**: the plan asks for 6 a day at most, the most overdue first ("The most overdue of the 101 due"),
  rather than every card that is due.
- **A wrong answer**: the feedback box shows the right answer with "See how to do it", which opens the worked
  solution above the mark scheme (the separate "Show worked solution" button waits until it is open), and "Try
  another like this" gives a new question of the same type. Full marks on a type that is in the mistake
  notebook says "Put right: off your mistake list".
- **Chapter page**: a card with the Practise button first, a count of what's not started and what's dropping
  marks, and "Just the N you're dropping marks on"; notes and the help and learn marks sit under it.
- **Mistake notebook**: the reason chips and the note fold into one line ("Why did you drop marks? Add a note",
  or what you chose), so each entry is about half the height.
- Look: the course choice and the easier-font tick line up with their text on a phone.
- Tests: `tests/mocks.test.ts` (chapters, the next mock, its papers, the scoped check, the plan) and
  `e2e/mock.spec.ts` (the link, home, Work through, Topics, Exams, taking it off, adding by hand, a wrong answer,
  put right, a chapter's weak types, with accessibility checks).
