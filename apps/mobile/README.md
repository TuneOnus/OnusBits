# OnusBits mobile

Run `npm ci` and `npm start` in `apps/mobile`. Use `npm run web` for a browser preview. Keep the checkout intact because Metro reads the same starter questions as the website from `../../services/api/seed`.

## Appearance

On Home, tap the theme icon beside the language switch. System follows your device. Light and Dark stay fixed. Reading uses a warm background, larger prompts and more line spacing. The selection is saved locally.

## Practice

Choose a topic or search for a question in Practice. Tap EN or தமிழ் to switch the prompt and review language. The timer is optional. Answer aloud or write notes, then compare your answer with the review points. Rate how confident you feel to complete the round.

Saved questions, language choice, completion times and self-ratings live in device storage. Notes disappear when you leave the round. The app does not record audio or send answers to a server. Uninstalling the app or clearing storage removes history.

## Structure

- `src/app` contains the Expo Router tabs and the round screen.
- `src/features/practice` maps the question sets into individual prompts and filters the catalog.
- `src/features/progress` counts days and keeps the latest self-rating per question.
- `src/providers/Study.tsx` loads and saves local state.
- `src/theme` and `src/components` hold reusable UI.

## Checks

Run `npm run typecheck`, `npm run lint` and `node --test tests/progress.test.mjs` with Node 24. Export the JavaScript bundles using `npx expo export --platform android --platform ios`. Check the keyboard, Tamil rendering, timers and persistence on real devices before release.
