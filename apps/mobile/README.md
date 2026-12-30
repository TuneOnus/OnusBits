# OnusBits mobile

Run `npm ci` and `npm start` in `apps/mobile`. Use `npm run web` for a browser preview. Keep the checkout intact because Metro reads the same starter questions as the website from `../../services/api/seed`.

## Appearance

On Home, tap the theme icon beside the language switch. System follows your device. Light and Dark stay fixed. Reading uses a warm background, larger prompts and more line spacing. The selection is saved locally.

## Daily challenge and Learn

Home rotates through the short coding exercises by local calendar day. Solve the daily challenge to reveal a suggested practice round. Below it, Home lists what is due: a round that went badly comes back the next day, a good one after 3, 7 and 21 days. In Learn, reveal a flashcard, rate your recall and revisit the cards you missed. The decks use the existing tech talk and behavioral prompts. You can also sketch a system request path by tapping components, then compare it with the walkthrough. Résumé review checks one English bullet using local writing rules. It discards the text when you leave.

## Courses

Learn → Courses shows the website's courses and lessons, in English or Tamil: text, code, tables, quizzes and interview questions. It needs a build with `EXPO_PUBLIC_WEB_URL`; without one the entry is hidden. The list comes from `/api/courses` and each lesson from `/api/courses/<id>`. The app keeps the list and the last 80 lessons opened, so they can be read again offline. Finished lessons are kept on the device, separately for each account, and are not synced with the website. Code is shown, not run: a link opens the lesson on the website for that and for the tutor.

## Study guide

Learn → Study guide holds the coding patterns, the level paths, the level finder and "Before you start". It works offline from `services/api/seed/pages/learn.json`, and takes newer words from `/api/learn` the way questions do. A question gets its tick when its latest round went well.

## Questions

The app comes with the starter questions in `services/api/seed`, and works offline with them. In a build with `EXPO_PUBLIC_WEB_URL`, each start also asks the website for the published questions (`/api/questions`) and keeps them on the device. They show the next time the app opens, so an edit in the admin needs two starts. A list that is broken or incomplete is ignored. A website without the API answers 404, and the app keeps the questions it has.

A question that is hidden in the admin leaves the lists. Its rounds stay on the device and count again when it is published again.

## Account setup

Offline practice works without configuration. To connect a native build, set `EXPO_PUBLIC_WEB_URL` to the HTTPS origin of the OnusBits **Next.js site** before starting or exporting Expo. The origin must serve `/api/account` routes backed by the configured OnusBits API. Use only a public origin, with no path, tokens or server credentials. Restart Metro after changing it. Expo browser previews require the web routes on the same origin, for example through a development reverse proxy. Localhost HTTP is accepted only in development.

Go to Progress → Account & sync to register, sign in, resume a session or reset a password. Save the one-time recovery code privately. Sessions use the web server’s HTTP-only cookie. After a restart the app opens with the account that was signed in last, also offline. Guest history and each signed-in profile are stored separately; the account screen offers to add a guest's rounds to the account. It also makes a new recovery code and deletes the account. Sign out while connected before sharing a device.

Signed-in round metadata is exchanged when the app opens or comes back, and after each round. Sync now does it at once and says what went wrong, if anything. The last six web results appear separately on the account screen. The API retains up to 3,000 rounds per user across platforms. Deploy the API owner check and the website’s mobile history display before enabling connected builds. No schema change is needed. Continue on desktop shares the corresponding web practice topic, excluding answers, timer state and notes. Quick coding is mobile-only.

## Quick coding

Tap Quick coding on Home or Practice to start a one-minute exercise. The Python and JavaScript questions (12 to start with, kind `quick-coding` in the admin) cover output prediction, missing expressions, bug spotting, line ordering, running time and step-by-step traces.

Select an answer, then tap Check answer. For line ordering, tap each line in sequence and tap again to remove it. The app compares the selection with a stored answer and shows an English or Tamil explanation. It does not run user code. Progress counts a question as solved when its latest attempt is correct. Unseen questions come first, followed by missed ones.

## Practice

Choose a topic, filter by status or difficulty, or search for a question in Practice. Tap EN or தமிழ் to switch the prompt and review language. The timer is optional. Answer aloud or write notes, then compare your answer with the review points, the target complexity and a solution in code. Hints open one at a time. Rate how confident you feel to complete the round, then go straight to the next question. Leaving with an unsaved answer asks first.

Saved questions, language choice, completion times, coding results and self-ratings live in device storage. Notes disappear when you leave the round. Clearing device storage removes the local copies. Synced results remain in the account.

## Voice interviews

Open Learn → Voice interview and choose Tech talk or Behavioral. Listen to the question in English or Tamil, type or dictate an answer, then edit it before continuing. Each round includes up to two follow-ups. Self-ratings count toward progress.

Scripted practice works offline with typed answers. Transcripts stay in memory and are excluded from progress sync. Playback depends on installed voices. The microphone starts only on request. The device speech service may process audio online. OnusBits does not save recordings. In-app dictation requires a native build with the speech recognition plugin. Rebuild with `npx expo run:android` or `npx expo run:ios` on macOS for iOS. In Expo Go use typing or keyboard dictation.

For optional AI feedback set `EXPO_PUBLIC_WEB_URL` to the OnusBits web origin and restart Expo. Check access and enable AI for the round. Each AI submission sends the conversation text to the server and its AI provider. Keep provider keys on the server.

## Structure

- `src/app` contains the Expo Router tabs and the screens over them: rounds, interviews, courses, the study guide and the account.
- `src/features/practice` maps the question sets into individual prompts (`library.ts`), downloads newer ones (`download.ts`) and filters the catalog.
- `src/features/course` fetches, keeps and draws lessons, and `src/features/study` reads the study guide.
- `src/features/progress` counts days, keeps the latest self-rating per question and picks what is due or next.
- `src/providers/Study.tsx` loads and saves local state.
- `src/theme` and `src/components` hold reusable UI.

## Checks

Run `npm run typecheck`, `npm run lint` and `node --test tests/*.test.mjs` with Node 24. Export the JavaScript bundles using `npx expo export --platform android --platform ios`. Check the keyboard, Tamil rendering, timers and persistence on real devices before release.
