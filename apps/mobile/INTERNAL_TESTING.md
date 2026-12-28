# OnusBits Android internal-test build (review only)

Default Expo config is unchanged: the earlier Android application ID and version
code were unset. The explicit `onusbits-internal-android` profile selects the
existing Play draft `com.tuneonus.onusbits`, local version 1.0.0/code 1. It does
not select a new Play entry or Expo project. Confirm package/version again before
building and keep any existing local installs and their records; a different
Android package cannot reuse old app-private storage automatically.

Only this preview/store AAB profile sets the offline flag and blanks the public
web origin. The mobile account client refuses all OnusBits web requests with
that flag, even if a conflicting web URL exists. Guest practice, scripted
interviews, local history and local resume checks stay in place. Account sync,
AI feedback (including Gemini), paid offers and payments are outside this
test. The device speech service may still process audio online only when the
user requests dictation; typed/scripted practice works offline. This is not
a claim that the entire OS has no network access.

Keep the full repository checkout because Metro consumes
`../../services/api/seed`. Do not modify the web Worker, gateway, backend or
provider settings. The native connected-account and AI flows require separate
controlled staging checks; no staging connection is encoded here.

Before starting a signed build, confirm an existing Expo project and valid
Android upload credential, free quota and owner's approval. Never create/reset
keys or initialize a competing Expo project automatically. The profile uses the
remote credential source and never increments the local version code or auto-
submits to Play. If no compatible credential exists, stop for owner decision.

Inspect the actual AAB package, version code, certificate, target SDK and 16 KB
alignment before any upload. Internal test with synthetic guest data: cold
offline start, practice and scripted interview, native speech permission,
Tamil rendering, storage/relaunch, and verify disabled account/AI choices.
No native AAB, physical QA or connected behavior is certified by this config.
