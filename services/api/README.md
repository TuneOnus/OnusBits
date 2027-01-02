# OnusBits API

The questions and accounts of OnusBits, in its own database (Neon), as its own service (Render).

- Public path: `/onusbits/v1/`. `questions` and `questions/:kind/:id` give published questions, and `questions/all` all of them at once for the mobile app, without tests and starting code. `pages/home` gives the words of the website's home page, `pages/learn` the study guide, `pages/site` the words of the Practice and Interview pages. `account/*` is register, login, logout, me, recovery, reset and delete, and `account/rounds` for finished rounds. `/health` and `/ready` are for Render; the admin pages may read `/ready` too.
- The web server calls it, with `WEB_SECRET` and the visitor's address, for the rate limits. Browsers call only `admin/*`, from the admin's address.
- An account is a username and a password, with no email. A one-time recovery code, shown at sign-up, resets a forgotten password.
- A question is one row: the columns every kind shares, and `body` for the rest, in the shape of the app's `features/<kind>/types.ts`. `status` is `draft`, `published` or `hidden`.
- A finished round is one row in `rounds`: its line in the history (newest 3000) and its full report (newest 60). Rounds about a resume keep no report, because it quotes the resume. All of it is deleted with the account.
- Before each AI call the web server asks `ai/use`, which counts it in `ai_use` against `ai_limits`. If the limits can't be read, the app makes no AI call and goes on with the scripted interviewer.
- `account/purchase` tells a signed-in person whether they have paid for the AI interviewer, and opens the checkout. OnusBuy (TuneOnus's shared checkout, in the core API) keeps the price, orders, payments and refunds. This API asks it, stores nothing, and has no Razorpay key or webhook. It works on staging only, in Test Mode, with `ONUSBUY_URL` and `ONUSBUY_PRODUCT_SECRET`. A refund ends the access within a minute.
- `seed/` holds the starter questions. The web app uses the same files when it runs without this API. `seed/pages/home.json` holds the first words of the home page, `seed/pages/learn.json` the study guide, `seed/pages/site.json` the Practice and Interview pages.

## For the admin (Central Admin in TuneOnus-Platform)

Base: `/onusbits/v1/admin`. Called from the browser at `ADMIN_ORIGINS`, with the staff member's core access token as `Authorization: Bearer`. Each request is checked with core's `GET /api/auth/me`, at `CORE_API_URL`. With `DATABASE_ENV=staging` that address must be set: a staging server never asks the live core by itself, and until then no staff get in. Superadmins get in; an admin needs `products.onusbits` there.

### Questions: `/admin/questions`

| Request | Body | Answer |
| --- | --- | --- |
| `GET /` | | `{ questions: [{ kind, id, title, about, level, minutes, group, status, released, version, updatedAt }] }`, all statuses, in order |
| `GET /:kind/:id` | | `{ question, status, released, version, updatedAt }` |
| `POST /` | `{ kind, questions: [...] }`, 1 to 200 | `201 { added }`. New ones are drafts, at the end. Saves all or none |
| `PUT /:kind/:id` | `{ version, question }` (whole, same id) | `{ status, version, updatedAt }` |
| `POST /:kind/:id/status` | `{ version, status }`: `draft`, `published`, `hidden` | `{ status, version, updatedAt }` |
| `DELETE /:kind/:id?version=` | | `{ deleted }`. Only a draft that was never published (`released: false`); any other answers `409` |

- Kinds: `coding`, `low-level-design`, `system-design`, `tech-talk`, `behavioral`, `ai-build`, `code-review`, `quick-coding` (only in the mobile app), and `resume` (only its card).
- Shapes: `src/questions/shapes.ts`. For an example of a kind, read any question of that kind, or `seed/<kind>.json`.
- `hintsTa` (low-level design) and `ta` in a check (system design) are the Tamil of a hint, and may be left out: then the English shows. After changing a hint, change its Tamil too.
- Send back the `version` you read. `409` with `{ version }` means that someone else saved first.
- Errors: `{ error }`, plus `problems: ["tests.0.args: ..."]` for one question, `questions: [{ index, id, problems }]` for a list, or `taken: [ids]`.
- `released` is true from the first time people could see a question. Rounds may refer to it, so it can be hidden, not deleted. Editing a published one goes live within a minute.
- The API does not run code. The standalone admin (`apps/admin`) runs a question's tests in the browser before publishing.

### Home page: `/admin/pages/home`

| Request | Body | Answer |
| --- | --- | --- |
| `GET /` | | `{ body, version, updatedAt }` |
| `PUT /` | `{ version, body }` (whole) | `{ version, updatedAt }`; `409` with `{ version }` when someone else saved first; `400` with `problems` |

- Shape: `src/pages/shapes.ts`. An answer to a question may link to a page of the app: `[words](/practice)`. The challenge must be a published question.
- A change shows on the website within a minute. When the API can't be reached, the site shows the words it was built with.

### Practice and Interview pages: `/admin/pages/site`

`GET` gives `{ body, version, updatedAt }`, `PUT` takes `{ version, body }`, checked by `src/pages/shapes.ts`. The row is added by the database setup.

### Study guide: `/admin/pages/learn`

Read and changed like the home page: `GET /` and `PUT /` with `{ version, body }`. It holds the pattern pages, the level paths, "Before you start", the level finder and the design coach's fixed questions. Shape: `src/pages/shapes.ts`. A question that a pattern or path names by id is left out of the website while it isn't published.

### Users: `/admin/users`

| Request | Body | Answer |
| --- | --- | --- |
| `GET /?search=&blocked=true&before=` | | `{ users: [{ id, username, joined, rounds, blocked, aiToday }], total, blocked, next }`, newest first, 100 at a time. For the next page send `next` as `before`; `null` means the end |
| `POST /:id/blocked` | `{ blocked: true }` or `false` | `{ id, username, blocked }` |

- `total` counts everyone the filters fit, `blocked` the blocked ones among those the search fits.
- `rounds` counts finished rounds saved to the account (at most 3000). `search` is a part of the username.
- Blocking signs every device out at once and stops new sign-ins. Nothing is deleted. The person can still use the app without an account, as anyone can.

### AI limits: `/admin/ai-limits`

| Request | Body | Answer |
| --- | --- | --- |
| `GET /` | | `{ callsPerDay, callsPerPerson, appCallsPerDay, usedToday, version, days: [{ day, calls }], people: [{ id, username, calls }], guests: { addresses, calls } }` |
| `PUT /` | `{ version, callsPerDay, callsPerPerson }`: whole numbers, or `null` | the same as `GET`; `409` with the current values when someone else saved first |

- They count from the next AI call on, with no deploy. `0` turns the AI off.
- `callsPerDay: null` means the app's own setting, shown in `appCallsPerDay` (`null` until the first AI call). `callsPerPerson: null` means no limit for one person. Both start as `null`.
- One interview is many calls: one for each answer, and one for the report.
- `days` has the days of the last week that had a call. `people` (20 at most) and `guests` are about today.
- A day starts at midnight UTC, 5:30 AM in India. Someone without an account is counted by network address, so people behind one connection share a count.

### Change log: `/admin/log`

| Request | Body | Answer |
| --- | --- | --- |
| `GET /?before=` | | `{ changes: [{ id, at, staff, action, kind, target, details }], next }`, newest first, 100 at a time |

- Written in the same statement as each change, by whichever admin made it. Refused changes are not in it, and nothing here changes or deletes a line.
- `kind` is a kind of question, `home`, `learn`, `ai-limits` or `user`. A person is kept by number: after their account is deleted, `target` is `null`.

## The course

The website's courses are pages in the same table (`course`, and `course-<lesson>`), and `GET /pages/:name` gives them to anyone who can reach the API. `apps/web/scripts/handbook.mjs` writes the text to one JSON file, and `apps/web/scripts/tag-runnable.mjs <file>` marks the Python that runs in the learner's browser (it runs each block to find out). The built file is `course/course-tracks.json`.

Lessons written after the handbook are in `course/added`: one file each, the new stages and the order of the courses in `outline.json`, the ways from brute force to best for older lessons in `ways/`, and mistakes corrected in `corrections.json`. `node apps/web/scripts/add-lessons.mjs` checks them and puts them into the built file, as often as you like; then run `tag-runnable.mjs` on it. Run both again after `handbook.mjs`.

On Render, put that file somewhere private (for example a private GitHub repository), set `COURSE_URL` to it (`https://api.github.com/repos/<owner>/<repo>/contents/<path>?ref=<branch>`) and `COURSE_TOKEN` to a token that can only read it, then deploy once with `SETUP_DATABASE=yes`. With a terminal: `npm run course -- course.json`.

Staff changes from the admin are in `course_edits`, never in the pages the course file writes, and are laid over them when a page is read: published text, added lessons, hidden ones and the order. Under `/admin/course`: `GET /` lists every lesson with its state, `GET` and `PUT /pages/:id` read and save a draft (`{ version, page }`), `POST /pages` adds a lesson, `POST /pages/:id/publish`, `/discard` and `/reset` (`{ version }`), `PUT /pages/:id/hidden` and `PUT /order` (`{ stage, ids }`). `PUT /layout` (`{ version, layout }`) saves the courses and stages staff chose, in the `course_layout` row of `pages`, so loading the file again keeps them. Version 0 means nothing was changed yet, and an old version is refused with 409.

## Local checks

    npm ci
    npm run build
    npm test

Tests use a throwaway database in memory and open no Neon connection.

## Database

`npm run db:setup` creates the tables and adds the starter questions. It needs `DATABASE_URL`, works only on this environment's own database, is safe to run again, and never changes a question or page that is there, except for adding the Tamil of a starter hint that has none, and the approaches of a coding exercise whose solution is still the starter's. (A starter question can't be deleted from the admin.)

The database must be named `onusbits`, or `onusbits_staging` when `DATABASE_ENV=staging`. Any other pair is refused before anything is changed.

On Render, set `SETUP_DATABASE` to `yes` for one deploy instead, also after an update that adds a migration. No terminal is needed. Until then `/ready` fails, and Render keeps the old version running.
