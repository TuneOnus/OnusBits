# OnusBits API

The questions and accounts of OnusBits, in its own database (Neon), as its own service (Render).

- Public path: `/onusbits/v1/`. `questions` and `questions/:kind/:id` give published questions. `account/*` is register, login, logout, me, recovery, reset and delete. `/health` and `/ready` are for Render.
- Only the web server calls it, so there is no CORS. It sends `WEB_SECRET` with the visitor's address, for the rate limits.
- An account is a username and a password, with no email. A one-time recovery code, shown at sign-up, resets a forgotten password.
- A question is one row: the columns every kind shares, and `body` for the rest, in the shape of the app's `features/<kind>/types.ts`. `status` is `draft`, `published` or `hidden`.
- `seed/` holds the starter questions. The web app uses the same files when it runs without this API.

## Local checks

    npm ci
    npm run build
    npm test

Tests use a throwaway database in memory and open no Neon connection.

## Database

`npm run db:setup` creates the tables and adds the starter questions. It needs `DATABASE_URL`, works only on a database named `onusbits`, is safe to run again, and never changes a question that is there. (One that was deleted comes back: hide it instead.)

On Render, set `SETUP_DATABASE` to `yes` for one deploy instead. No terminal is needed.
