# OnusBits

Practise for tech interviews in English and Tamil, either with a voice interviewer (Interview) or alone at your own pace (Practice).

- **Coding**: explain the idea, write Python or JavaScript, run the tests, defend it. Hints, solutions, target complexity.
- **Low-level design**: write the classes in any of six languages, then the requirements change.
- **System design**: scope, draw on a board, then go deep.
- **Tech talk and Behavioral**: answer aloud, by topic, role or skill, with feedback on each answer.
- **AI skills**: review a change that an assistant wrote, or build with an assistant that makes mistakes.
- **Resume**: import a PDF or Word file, edit, fit it to a job without inventing anything, and be interviewed on it.
- **Home**: what to repeat today, what is next at your level, streak and past scores.

## Repository layout

```text
apps/
  web/             Next.js, TypeScript and Cloudflare Workers
    src/           app, features, config and shared
    public/        Static assets and browser worker
    scripts/       Build helpers
    test/          Web and Worker checks
  mobile/          Expo and React Native
  admin/           Staff admin: Next.js, for Cloudflare Workers
services/
  api/             Accounts, questions, migrations and seed data
```

Each app and service manages its own dependencies. Run web commands from `apps/web` and API commands from [services/api](services/api/README.md).

## Run the web app

```bash
cd apps/web
npm ci
npm run dev
```

Open http://localhost:3000. It works without any key, with a scripted demo interviewer. Use Chrome for speech input.

## Run the mobile app

From the repository root:

```bash
cd apps/mobile
npm ci
npm start
```

The [mobile app](apps/mobile/README.md) offers the courses and study guide, daily coding challenges, flashcards, system design practice, résumé bullet checks and optional account sync. Mobile voice interviews support scripted practice and optional AI feedback. Running code and editing resumes are web features. Expo Router routes live in `apps/mobile/src/app` and reusable components in `apps/mobile/src/components`. Keep API secrets and AI provider keys on the server.

## Run the admin

[apps/admin](apps/admin/README.md) manages questions, users and AI limits through `services/api`. It is not deployed.

## Turn on the AI interviewer

In `apps/web`, copy `.env.example` to `.env.local` and fill in `GEMINI_API_KEY`. To use Claude, set `AI_PROVIDER=claude` and `ANTHROPIC_API_KEY`. The models are in `src/config/ai.ts`.

On Google's free tier, what people say and write may be used to improve Google's products and read by reviewers. The app says so, and asks before a resume is sent. With billing on, set `GEMINI_PAID=yes`. When the day's allowance is used up, interviews go on with the scripted interviewer.

On a public server, set `APP_ACCESS_CODE` too (a long random one). Only people with the code get the AI interviewer. Without it, a production server stays in demo mode. Also set a spend limit with the AI company. With the API running, the calls a day for the whole app and for one person are set in the TuneOnus admin.

## Turn on the database and accounts

The API in `services/api` holds the questions and accounts, in its own database. Its README says how to set it up. Then give the app `API_URL` and `API_SECRET` (see `.env.example`). Without them, the app uses the starter questions and shows no sign-in.

## The support chat (staging only)

A round button on every page opens a chat, in English or Tamil, with an AI assistant or our staff, through OnusSync (`FloatingChat` of `@onussync/react`, an exact version). It follows the design tested in SkillOnus. It shows for one signed-in test account only, and nothing is stored or sent to OnusSync before that person presses Start.

The browser calls only this site, at `/support-chat`. That route checks the account's session with the API, refuses contact and payment details and recovery codes, adds the app ID and passes the call on. OnusSync gets no cookie, username, score or code.

Set all three on the Worker `onusbits-preview`, under Settings, Variables and Secrets (not the build variables), next to `API_URL` and `API_SECRET`:

| Name | Value |
| --- | --- |
| `PREVIEW_ONUSSYNC_URL` | OnusSync's staging address: https, `staging` in its name, no path or slash at the end |
| `PREVIEW_ONUSSYNC_APP_ID` | The ID (`wa_...`) of OnusBits's own web app, in its own workspace. Not SkillOnus's. Save it as a secret |
| `PREVIEW_CHAT_USER` | The username of the one test account |

In OnusSync staging, allow only the origin `https://onusbits-preview.tuneonus.workers.dev`. Its People only setting keeps every chat with staff, so that no AI is asked. The chat stays off when a value is missing or wrong, at any address but workers.dev and localhost, and the public build refuses the settings. Taking one value away turns it off.

`apps/web/test/chat/check.mjs` tries it in a browser with a stand-in for OnusSync; how to run it is at the top of the file.

## The demo on Cloudflare

Development uses Turbopack. Production uses Webpack to keep the standalone build under the web app root for OpenNext.

Set the connected web build root to `apps/web` and keep the full checkout available. The build imports starter questions from `services/api/seed`. Include changes to that directory in any build watch filters. The Render API still uses `services/api/render.yaml`.

`npm run cf:build` builds the app for Cloudflare Workers (OpenNext), and `npm run cf:preview` runs that build at http://127.0.0.1:8787, with no Cloudflare account. `npm run cf:deploy` publishes it as the Worker `onusbits-preview` on a workers.dev address, never on `onusbits`, which serves bits.tuneonus.com. `npm run cf:check` tries the last build in the Workers runtime with the real API code and a database in memory (first `npm ci` in `services/api`): questions, sign-up, sign-in, redirects and a broken secret. Without any settings it is the demo: starter questions, the scripted interviewer, no sign-in and no AI calls. Search engines are told to leave it out.

Build it where there is no `.env` file, because the build copies those values into the Worker. The home page and the lists are made during the build, so a later version that uses the API needs `API_URL` while building as well as on the Worker.

## The public site on Cloudflare

`npm run live:deploy` (in `apps/web`) builds and publishes the free version as the Worker `onusbits` on bits.tuneonus.com, with `wrangler.live.jsonc`. It has no accounts, AI or payments, and needs no settings: the script stops when it finds any. Run it by hand from a clean checkout, only after the owner's approval. `npm run live:build` only builds. To go back, choose the version before it in Cloudflare, under the Worker's Deployments.

The privacy page follows the server's settings, so it stays true when accounts or the AI are turned on. After changing it or the terms, change `legalDate` in `src/config/brand.ts`.

## Change the name

Edit `apps/web/src/config/brand.ts`: every page takes the name from there. Only this title and `package.json` repeat it.

## How it is built

Next.js and TypeScript for the pages and the AI calls, and a separate API in `services/api`. The folders below are relative to `apps/web/src`.

- `features/interviewer`: the engine every round shares: the talk, the clock, the room, the prompts and the review.
- `features/coding`, `classes`, `design`, `talk`, `ai-skills`: the kinds of rounds, each with its room, rules and score.
- `features/resume`: the resume editor, import, tailoring and its fact check.
- `features/score`: the score and the report page. `features/progress`: history, level, spaced review, the home page and the lists.
- `features/runner`: runs people's code in their browser. `features/voice`: speaking and listening, with the browser's own speech.
- `features/questions`: where questions come from: the API, or the starter set in `services/api/seed`. `features/home`: the words of the home page, from the same places. `features/account`: signing in. `features/support`: the support chat.
- `features/access`: who gets the AI interviewer.
- `shared`: the AI connection, saving and small helpers. It knows no feature.
- `app`: the pages. `rounds.ts`, `rooms.ts` and `server-rounds.ts` list the kinds of rounds; a new kind joins there.

A feature uses another one only through its `index.ts` (or `server.ts` on the server). A test checks this.

The candidate's code runs in their own browser (`apps/web/public/runner/worker.js`: Python through Pyodide, or JavaScript), never on the server. Reports and history are saved in the browser, and in the account of a person who signed in (`features/account/sync.ts`). Resumes, and reports on them, stay in the browser.

After changing a starter question, run the tests: they check the solutions and the board rules.

## Test the web app from the repository root

```bash
npm --prefix apps/web test
```
