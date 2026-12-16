# Working on Anon

This repo is the source of truth for the Anon app's code. The scheduled "Anon chat app" build task pulls this repo at the start of every run and pushes to it at the end.

## Files
- `index.html` is the entire web app. Edit this file; never rebuild it from scratch or drop working features.
- `mobile/` is the iOS app (Expo SDK 58, React Native, Expo Router, TypeScript). Follow `mobile/AGENTS.md`. Front-end only: it uses the in-memory sample store in `mobile/src/data.ts`. Add packages with `EXPO_OFFLINE=1 npx expo install <pkg>` (api.expo.dev is blocked from the build sandbox). Never commit `node_modules`. Run `npx tsc --noEmit` before committing.
- Keep the two apps looking and behaving alike: a feature or look change on one should land on the other in the same run where possible.
- `docs/MVP.md` mirrors the Claude Doc plan (https://claude.ai/artifact/1UDiiqUqQXTzHJGLj5d5SN). The Claude Doc stays the place Bradley reads and comments; refresh this copy from it each run (Claude_Docs export, markdown).
- `docs/CHANGELOG.md` gets one line per run.

## Each run
1. **Pull:** clone (or `git pull`) `https://github.com/Lbradleyd/anon` and work on `main`.
2. **Build:** make this run's small change in both apps: `index.html` (web) and `mobile/` (iOS).
3. **Test the iOS app:** in `mobile/`, `npm install`, `npx tsc --noEmit`, then `EXPO_OFFLINE=1 CI=1 npx expo export --platform web --output-dir /tmp/anon-web`, serve that folder and screenshot the feed and a chat in Playwright at 390x844 (is_mobile, has_touch). Check console errors.
   **Test the web app:** load `index.html` in Playwright with an in-memory mock of `window.claude.use('db')` (doc/collection/get/set/update/add/onSnapshot/orderBy/limit) injected via `addInitScript`. Check console errors (blocked Google Fonts are fine).
4. **Commit and push:** `git add -A && git commit -m "<date>: <what changed>" && git push origin main`. Commit as `Claude <noreply@anthropic.com>`. Never force-push.
5. **Publish:** publish `index.html` from the repo to the live artifact https://claude.ai/artifact/9S6vo5sqSKc4ayAFgsWoSQ (same artifact, get its current version first). Keep capabilities as they are unless a new one is added, then pass the full set.
6. **Log:** add a line to `docs/CHANGELOG.md` and to the Build log in the Claude Doc, include the commit link in the run email.

## Rules
- Keep the look: orange `#ff5a1f`, pink `#ff2e7e`, Sora headings + Inter body, rounded bubbles.
- Anonymous messages never carry a name; named messages never carry an alias.
- No secrets, keys or phone numbers in the repo.
