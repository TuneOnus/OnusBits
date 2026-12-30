# OnusBits admin

A separate admin for OnusBits: questions, courses, the home page, the words of the Practice and Interview pages, users, AI limits, payments (read only) and settings. It has no server or database of its own. It uses:

- `services/api`, the existing OnusBits API, for everything about OnusBits. Its contract is in [its README](../../services/api/README.md).
- TuneOnus core, for the staff sign-in, two-step codes and permissions. The API checks each request with core, so the rules hold without this screen.
- OnusBuy, through core, for the order summary.

The OnusBits section in Central Admin (TuneOnus-Platform) stays as it is, and is the way back.

## Folders

- `src/features/<name>`: `session`, `dashboard`, `questions`, `course`, `home-page`, `users`, `ai-limits`, `payments`, `change-log`, `settings`. A feature uses another only through its `index.ts`; a test checks this.
- `src/shared`: the two servers (`api.ts`), loading, and small parts of the screen. It knows no feature.
- `src/config/target.ts`: the only addresses this admin may use.
- `src/app`: the pages and their frame.

Questions are checked with the API's own rules (`services/api/src/questions/shapes.ts`), and the home page with `services/api/src/pages/shapes.ts`, so keep the full checkout when building. A new kind of question joins in `features/questions/kinds.ts`.

"Run the tests" in a question runs its code in the browser, with the web app's own worker (`apps/web/public/runner/worker.js`) and Python (Pyodide). `scripts/copy-assets.mjs` puts both in `public/` before a build or a test; don't edit them there.

## The course

Course lists every lesson by stage. A lesson's title, English and Tamil text, questions and lab code can be changed and saved as a draft, which only staff see, then published. Lessons can be added, hidden and put in order.

Under "Courses and stages" on the same screen: add a course, rename it, choose its stages, order or hide courses, add a stage and rename stages. A new course or stage appears on the website once it has a published lesson. These take effect at once, without a draft. Once saved, the admin's list of courses wins over the file's; a course or stage that is new in the file is still added.

These changes are kept apart from the course file, so loading the file again never overwrites them: a lesson changed here stays as changed until "Use the file's text".

## Run and test

    npm ci
    npm run lint     # type check
    npm test         # needs npm ci in services/api first

The tests run the screens against the real API code with a database in memory and a stand-in for core. They call no hosted server and no AI company.

`npm run dev` opens http://localhost:3002. It expects the API at port 5000 with `ADMIN_ORIGINS=http://localhost:3002` and `CORE_API_URL=http://localhost:5001`, and core at port 5001 with the same `ADMIN_ORIGINS`.

## Settings

Two public values, read while building (`.env.example`). The build stops when they are missing or not an allowed pair, and the page signs nobody in at any other address. There are no secrets, and there is no production entry until the owner approves one.

## Cloudflare: prepared, not deployed

`npm run cf:dry-run` builds the Worker and shows what a deploy would send, without an account. There is no deploy script on purpose. The Worker `onusbits-admin-staging` and the address `onusbits-admin.tuneonus.com` are proposals.

After the owner approves a staging Worker:

1. This admin, while building: `NEXT_PUBLIC_ADMIN_ENV`, `NEXT_PUBLIC_ADMIN_ORIGIN`. Build root `apps/admin`, with the full checkout.
2. OnusBits staging API: add the admin's address to `ADMIN_ORIGINS`, and set `CORE_API_URL` to the staging core. While it is empty, no staff get in.
3. Staging core: add the address to `ADMIN_ORIGINS`. If the staging gateway has `CORS_ORIGINS` or `CORE_CORS_ORIGINS`, add it there too.

The address must be on `tuneonus.workers.dev`, the same site as the staging gateway. Elsewhere the browser does not send core's refresh cookie, and each reload needs a new sign-in.

## What is changed in the code, not here

- The AI prompts, the scripted interviewer, scores and their weights, the parts of the design board, resume questions.
- Menus, buttons in the rounds, the names of the rounds inside a round and in reports (the cards on the Practice and Interview pages are changed here), privacy and terms, and the home page's answer about where progress is saved.
- The price: OnusBuy has it. The AI model: a setting of the web app.

bits.tuneonus.com runs without the API for now, so nothing from this admin reaches it. The staging site and app builds that point to it get the changes.

## What the servers do not offer yet

- Core has no `onusbits` product permission, so only superadmins get in.
- No way to try a draft in the learner app. It needs a link with a short-lived key, which is the owner's decision.
- A published question can't be deleted, only hidden. AI use is kept for a week.
- No order list, refund or proof of payment for staff.
