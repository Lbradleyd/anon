# Working on Anon

This repo is the source of truth for the Anon app's code. Claude owns the build, with Bradley steering by email. Two scheduled tasks work on it:

- **Hourly build run:** one small task from `docs/BACKLOG.md`, then commit and push. No screenshots, no email.
- **Review run (6:24am and 3:24pm Mountain):** checks everything built since the last review, screenshots both apps, researches what would make Anon more useful, refills and reorders the backlog, updates the Claude Doc, and emails Bradley.

## Files
- `index.html` is the entire web app. Edit this file; never rebuild it from scratch or drop working features.
- `mobile/` is the iOS app (Expo SDK 58, React Native, Expo Router, TypeScript). Follow `mobile/AGENTS.md`. Front-end only: it uses the in-memory sample store in `mobile/src/data.ts`. Add packages with `EXPO_OFFLINE=1 npx expo install <pkg>` (api.expo.dev is blocked from the build sandbox). Never commit `node_modules`. Run `npx tsc --noEmit` before committing.
- Keep the two apps looking and behaving alike.
- `docs/BACKLOG.md` is the work queue: "Bradley's requests" first, then "Up next" in order.
- `docs/CHANGELOG.md` gets one line per run that changes code.
- `docs/MVP.md` mirrors the Claude Doc plan (https://claude.ai/artifact/1UDiiqUqQXTzHJGLj5d5SN). Review runs refresh it. Bradley reads and comments in the Claude Doc.

## Hourly build run
1. `git clone --depth 1` the repo (or `git pull` if present). Work on `main`.
2. Take the first unchecked task under "Bradley's requests", else under "Up next". If it's too big, split it in the backlog and do part one.
3. Build it with targeted edits. Web: quick Playwright load of `index.html` with the db mock, check for console errors. iOS: `npm install` (only if `node_modules` is missing) and `npx tsc --noEmit`; run the web export only if the task changes layout.
4. Check it off in `docs/BACKLOG.md` (move to "Done" with date), add a `docs/CHANGELOG.md` line, commit as `Claude <noreply@anthropic.com>` with message `<date> <time>: <task>`, push (`git -c push.negotiate=true push origin main`; on rejection `git pull --rebase` once and retry; never force-push).
5. If `index.html` changed, publish it to https://claude.ai/artifact/9S6vo5sqSKc4ayAFgsWoSQ.
6. If the build breaks and can't be fixed in this run, revert your change, add a "Needs fix" note at the top of "Up next", and stop.

## Review run
1. Pull. Read Bradley's email replies since the last review email; put requests under "Bradley's requests", mark ideas approved/rejected/later.
2. Screenshot both apps: web desktop 1280x800 + phone 390x780 (db mock via `addInitScript`); iOS via `EXPO_OFFLINE=1 CI=1 npx expo export --platform web --output-dir /tmp/anon-web`, served and shot at 390x844 (is_mobile, has_touch). Fix anything broken first.
3. Research (at most 3 web searches): what makes group chat and anonymous apps useful and safe, what similar apps do well or got wrong. Turn findings into 1-3 small, concrete backlog tasks with a source link.
4. Reorder "Up next" so the most valuable small tasks come first. Keep 8-15 tasks queued.
5. Update the Claude Doc: one Build log line summarizing the commits since the last review, new ideas under "Ideas" as Proposed. Refresh `docs/MVP.md`. Commit and push.
6. Email Bradley (see the scheduled task for the format).

## Rules
- Keep the look: orange `#ff5a1f`, pink `#ff2e7e`, Sora headings + Inter body, rounded bubbles.
- Anonymous messages never carry a name; named messages never carry an alias.
- No secrets, keys or phone numbers in the repo.
- Front end only until Bradley asks for the backend.
