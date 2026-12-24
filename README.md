# Interview practice app

Mock coding interviews: explain your idea aloud, write the code, defend it, get a score. Questions and explanations are in English and Tamil.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. It works without any key, with a scripted demo interviewer. Use Chrome for speech input.

## Turn on the AI interviewer

Copy `.env.example` to `.env.local` and fill in `ANTHROPIC_API_KEY`. Without `ANTHROPIC_MODEL`, the model in `config/ai.ts` is used. The provider keeps requests to that model for 30 days.

On a public server, set `APP_ACCESS_CODE` too (a long random one). Only people with the code get the AI interviewer. Without it, a production server stays in demo mode. Also set a monthly spend limit in the Claude Console.

## Change the name

Edit `config/brand.ts`. Nothing else holds the name.

## How it is built

Next.js and TypeScript: page and server in one project. Each feature has its own folder.

- `features/coding`: the interview room, the editor, the questions and the interviewer's rules.
- `features/voice`: speaking and listening, with the browser's own speech.
- `features/score`: scoring, the AI review and the report page.
- `features/access`: who gets the AI interviewer.
- `shared`: the AI connection, saving and small helpers. It knows no feature.
- `app`: the pages, which join features together.

A feature uses another one only through its `index.ts` (or `server.ts` on the server). A test checks this.

The candidate's code runs in their own browser (`public/runner/worker.js`: Python through Pyodide, or JavaScript), never on the server. For now, reports are saved only in the person's browser.

After adding a question in `features/coding/problems`, run the tests: they check its solutions.

## Test it

```bash
npm test
```
