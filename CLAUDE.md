# Working on Anon

This repo is the source of truth for the Anon app's code. The scheduled "Anon chat app" build task pulls this repo at the start of every run and pushes to it at the end.

## Files
- `index.html` is the entire app. Edit this file; never rebuild it from scratch or drop working features.
- `docs/MVP.md` mirrors the Claude Doc plan (https://claude.ai/artifact/1UDiiqUqQXTzHJGLj5d5SN). The Claude Doc stays the place Bradley reads and comments; refresh this copy from it each run (Claude_Docs export, markdown).
- `docs/CHANGELOG.md` gets one line per run.

## Each run
1. **Pull:** clone (or `git pull`) `https://github.com/Lbradleyd/anon` and work on `main`.
2. **Build:** make the one small change for this run in `index.html`.
3. **Test:** load `index.html` in Playwright with an in-memory mock of `window.claude.use('db')` (doc/collection/get/set/update/add/onSnapshot/orderBy/limit) injected via `addInitScript`. Check console errors (blocked Google Fonts are fine).
4. **Commit and push:** `git add -A && git commit -m "<date>: <what changed>" && git push origin main`. Commit as `Claude <noreply@anthropic.com>`. Never force-push.
5. **Publish:** publish `index.html` from the repo to the live artifact https://claude.ai/artifact/9S6vo5sqSKc4ayAFgsWoSQ (same artifact, get its current version first). Keep capabilities as they are unless a new one is added, then pass the full set.
6. **Log:** add a line to `docs/CHANGELOG.md` and to the Build log in the Claude Doc, include the commit link in the run email.

## Rules
- Keep the look: orange `#ff5a1f`, pink `#ff2e7e`, Sora headings + Inter body, rounded bubbles.
- Anonymous messages never carry a name; named messages never carry an alias.
- No secrets, keys or phone numbers in the repo.
