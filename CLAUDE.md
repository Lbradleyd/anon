# Working on Anon

This repo is the source of truth for the Anon app's code. The Claude Doc (https://claude.ai/artifact/1UDiiqUqQXTzHJGLj5d5SN) is the source of truth for what the app should look like and do; only Bradley's words (email replies, doc edits, doc comments) change it. Two scheduled tasks work on it:

- **Hourly build run:** one feature-sized task from `docs/BACKLOG.md` (a whole feature or flow slice, usually on both apps), then commit and push. No screenshots, no email.
- **Check-in run (8:24am and 8:24pm Mountain):** brings the doc in line with Bradley's latest input, checks the build against the doc with screenshots, updates the Roadmap, rewrites the backlog as feature-sized tasks in the most efficient order, and emails Bradley.

## Files
- `index.html` is the entire web app. Edit this file; never rebuild it from scratch or drop working features.
- `mobile/` is the iOS app (Expo SDK 58, React Native, Expo Router, TypeScript). Follow `mobile/AGENTS.md`. Front-end only: it uses the in-memory sample store in `mobile/src/data.ts`. Add packages with `EXPO_OFFLINE=1 npx expo install <pkg>` (api.expo.dev is blocked from the build sandbox). Never commit `node_modules`. Run `npx tsc --noEmit` before committing.
- Keep the two apps looking and behaving alike.
- `docs/BACKLOG.md` is the work queue: "Bradley's requests" first, then "Up next" in order.
- `docs/CHANGELOG.md` gets one line per run that changes code.
- `docs/MVP.md` mirrors the Claude Doc plan (https://claude.ai/artifact/1UDiiqUqQXTzHJGLj5d5SN). Review runs refresh it. Bradley reads and comments in the Claude Doc.

## Hourly build run
1. `git clone --depth 1` the repo (or `git pull` if present). Work on `main`.
2. Take the first unchecked task under "Bradley's requests", else under "Up next". Tasks are feature-sized (roughly 200-600 changed lines). If one is bigger, split it at a natural seam so each part leaves the app working and shows something new, and do part one. Never spend a run on a lone cosmetic tweak: fold it into the feature task for that screen.
3. Build it with targeted edits. `[both]` tasks change web and iOS in the same run. Web: Playwright load of `index.html` with the db mock, exercise the new flow, check for console errors. iOS: `npm install` (only if `node_modules` is missing) and `npx tsc --noEmit`; run the web export if the task changes layout or adds a package.
4. Check it off in `docs/BACKLOG.md` (move to "Done" with date), add a `docs/CHANGELOG.md` line, commit as `Claude <noreply@anthropic.com>` with message `<date> <time>: <task>`, push (`git -c push.negotiate=true push origin main`; on rejection `git pull --rebase` once and retry; never force-push).
5. If `index.html` changed, publish it to https://claude.ai/artifact/9S6vo5sqSKc4ayAFgsWoSQ.
6. If the build breaks and can't be fixed in this run, revert your change, add a "Needs fix" note at the top of "Up next", and stop.

## Check-in run
1. Pull. Read the Claude Doc and its comments, and Bradley's email replies since the last check-in. Apply his input to the doc so it says exactly what he wants; answer comments addressed to Claude.
2. Screenshot both apps and compare each MVP feature and the current Roadmap milestone with the doc: built, partly built, missing, or different. Fix anything broken first.
3. Research (at most 2 web searches) how strong apps handle the next milestone.
4. Update the Roadmap in the doc and rewrite "Up next" as 6-10 feature-sized tasks for the next 1-2 milestones, dependencies first.
5. Add a Build log line, refresh `docs/MVP.md`, commit and push.
6. Email Bradley (see the scheduled task for the format).

## Rules
- Keep the look: black main (`#0a0a0a`/`#141414`) with red used sparingly as the accent (`#e11d2e`/`#ff4d5a`): red only for primary buttons, your own bubbles, today, unread/new dots and the active tab. Selected chips, toggles and segmented controls are white-on-black (ink on bg), avatars neutral grey, no red glows or red-to-dark-red gradients, neutral hover borders (Bradley 2026-12-18: "make it look cleaner"). Notices (toasts) are not bubbles: they slide in from the top right into the header, left of the profile icon, as a red dot + text with a soft pulsing red glow behind. Every page is split into clear sections: each section gets a hairline divider above it (`border-top:1px solid var(--line)`), breathing room, and a heading with a short red accent bar; never stack unrelated blocks without a separator (Bradley 2026-12-18: "use some sort of separator to help understand"). Dark by default with a light mode, Figtree type, rounded bubbles. The check-in run keeps this line in step with the doc.
- Anonymous messages never carry a name; named messages never carry an alias.
- No secrets, keys or phone numbers in the repo. (`web/firebase-config.js` is the Firebase web config, which is public by design and is allowed.)

## Public web site (Firebase + GitHub Pages)
- The public site is https://lbradleyd.github.io/anon/, served from the `gh-pages` branch. It is the same `index.html` plus `web/firebase-shim.js`, which stands in for Claude's `db`/`user` capabilities with Firestore + Google sign-in (no live typing there yet).
- After any run that changes `index.html` or `web/`, run `./scripts/build-site.sh` and push `site/` to `gh-pages` (`git -C site init`, commit, `git push -f <repo-url> HEAD:gh-pages` from a temp clone is fine for this branch only). `site/` itself is not committed on `main`.
- Security rules live in `firestore.rules`; Bradley pastes them into the Firebase console (no CLI login here). Keep `index.html` free of claude.ai-only assumptions the build can't swap.
- Backend started 2026-12-18 (Bradley asked to go live, web first). The web app's backend is the artifact's `db` + `user` capabilities: `users/{uid}` is keyed on the viewer's Claude account id (`user.id()`), never a random local id. iOS stays on sample data until Bradley says otherwise.
