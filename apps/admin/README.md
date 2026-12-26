# OnusBits admin

A separate admin for OnusBits: questions, the home page, users, AI limits, payments (read only) and settings. It has no server or database of its own. It uses:

- `services/api`, the existing OnusBits API, for everything about OnusBits. Its contract is in [its README](../../services/api/README.md).
- TuneOnus core, for the staff sign-in, two-step codes and permissions. The API checks each request with core, so the rules hold without this screen.
- OnusBuy, through core, for the order summary.

The OnusBits section in Central Admin (TuneOnus-Platform) stays as it is, and is the way back.

## Folders

- `src/features/<name>`: `session`, `dashboard`, `questions`, `home-page`, `users`, `ai-limits`, `payments`, `change-log`, `settings`. A feature uses another only through its `index.ts`; a test checks this.
- `src/shared`: the two servers (`api.ts`), loading, and small parts of the screen. It knows no feature.
- `src/config/target.ts`: the only addresses this admin may use.
- `src/app`: the pages and their frame.

Questions are checked with the API's own rules (`services/api/src/questions/shapes.ts`), and the home page with `services/api/src/pages/shapes.ts`, so keep the full checkout when building. A new kind of question joins in `features/questions/kinds.ts`.

"Run the tests" in a question runs its code in the browser, with the web app's own worker (`apps/web/public/runner/worker.js`) and Python (Pyodide). `scripts/copy-assets.mjs` puts both in `public/` before a build or a test; don't edit them there.

## Run and test

    npm ci
    npm run lint     # type check
    npm test         # needs npm ci in services/api first

The tests run the screens against the real API code with a database in memory and a stand-in for core. They call no hosted server and no AI company.

`npm run dev` opens http://localhost:3002. It expects the API at port 5000 with `ADMIN_ORIGINS=http://localhost:3002` and `CORE_API_URL=http://localhost:5001`, and core at port 5001 with the same `ADMIN_ORIGINS`.

## Settings

Two public values, read while building (`.env.example`). The build stops when they are missing or not an allowed pair, and the page signs nobody in at any other address. There are no secrets, and there is no production entry until the owner approves one.

## Cloudflare: staging configuration, not deployed

The only approved staging target for this configuration is the `development` Preview of Worker `onusbits-admin`, at `https://development-onusbits-admin.tuneonus.workers.dev`. The default Worker route is disabled; there are no custom domains, production settings, variables or secrets in Wrangler. The Central Admin section remains unchanged.

From a clean full checkout (Node 24), review the local bundle without a Cloudflare account:

    npm --prefix services/api ci
    cd apps/admin
    npm ci
    npm run lint
    npm test -- test/units.test.ts -t "only the exact servers"
    NEXT_PUBLIC_ADMIN_ENV=staging NEXT_PUBLIC_ADMIN_ORIGIN=https://development-onusbits-admin.tuneonus.workers.dev npm run cf:dry-run

Keep `services/api` and `apps/web/public/runner/worker.js` available when building. Do not include `.env` or `.dev.vars` files or any live keys. `cf:dry-run` does not create a Worker or deploy anything.

Only after separate hosting approval and the existing staging API schema, home row and `/ready` have passed verification:

1. Build root `apps/admin`; keep full checkout. Build command `npm run cf:build`; Preview command `npx wrangler preview --name development`. Only `development` may run the Cloudflare Builds job; do not enable production builds or a production deploy command.
2. Build public values: `NEXT_PUBLIC_ADMIN_ENV=staging` and `NEXT_PUBLIC_ADMIN_ORIGIN=https://development-onusbits-admin.tuneonus.workers.dev`.
3. Existing OnusBits staging API `https://onusbits-api.onrender.com/onusbits/v1`: append the approved admin origin to `ADMIN_ORIGINS`, and verify `CORE_API_URL` is staging only. If core is not set, no staff get in. No other API or database changes are authorized by this configuration.
4. Existing staging core/gateway: allow exactly the same admin origin, preserving existing origins. Core `https://tuneonus-api-router-staging.tuneonus.workers.dev` stays on the same site as the admin for its refresh cookie. Neither production nor live payment is enabled here.

Only after verifying the guest sign-in page and old/new credentials-enabled CORS should approved synthetic staff test authenticated admin operations. Do not create storage, routes or extra Workers.

## What is changed in the code, not here

- The AI prompts, the scripted interviewer, scores and their weights, the parts of the design board, resume questions.
- Menus, buttons in the rounds, the names of the rounds, the banners of the Interview and Practice pages, privacy and terms, and the home page's answer about where progress is saved.
- The price: OnusBuy has it. The AI model: a setting of the web app.

bits.tuneonus.com runs without the API for now, so nothing from this admin reaches it. The staging site and app builds that point to it get the changes.

## What the servers do not offer yet

- Core has no `onusbits` product permission, so only superadmins get in.
- No way to try a draft in the learner app. It needs a link with a short-lived key, which is the owner's decision.
- A published question can't be deleted, only hidden. AI use is kept for a week.
- No order list, refund or proof of payment for staff.
