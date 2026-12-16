# Changelog

One line per build run: date — what changed (technical note); next; issues.

- 2026-12-15 — Filled MVP feature set and Anonymity mechanics in the plan doc; next: User flows, Safety.
- 2026-12-15 — Built Task 1 (Anon v1): feed, chat, create/join by code, aliases + SVG avatars, `db` messages, Send as Anon / Send as me, 5-member gate with test mode; issues: chat list is per browser (localStorage), named sender is a typed name, one db doc per message.
- 2026-12-15 — Added phone login UI (3 steps) and user icon + profile sheet. `gate()` builds a full-screen overlay; `user={phone,name,since}` stays in localStorage, never in db. Issues: no real SMS yet.
- 2026-12-15 — Moved the project into GitHub (`Lbradleyd/anon`): `index.html` is the live page source, `docs/MVP.md` mirrors the plan doc. Scheduled runs now pull, build, commit and push here.
- 2026-12-15 — Started the iOS app in `mobile/` (Expo SDK 58 + Expo Router + TypeScript): home feed and chat screen matching the web look, seeded SVG avatars, Send as Anon / Send as me, 5-member gate + test mode, in-memory sample data. Runs now build web + iOS each run.
- 2026-12-15 22:55 — iOS phone login: new `src/app/login.tsx` (number → code → name, UI only); `state.user` + `login()` in useStore; feed redirects to /login until logged in.
- 2026-12-15 23:50 — iOS profile sheet: new `src/Profile.tsx` (Modal; `Initial` avatar uses react-native-svg LinearGradient orange→pink, masked phone, Edit name, Log out); `setName()`/`logout()` in useStore; feed user icon opens it.
- 2026-12-16 00:55 — iOS join card: feed Join → `openCode()` (unknown codes open an empty chat); chat screen shows avatar + alias card with Reroll / Join chat when not a member; `joinChat()` rerolls taken aliases. Sample unjoined chat `fridaynight`.
- 2026-12-16 01:55 — [web] Font swapped to Figtree (Spotify Circular-like) per Bradley's 12/15 email; Google Fonts link + body/h1-h3/.uicon/.gi font stacks; headings 800 with -0.02em tracking. Added Bradley's look requests (black+red, light mode, centered buttons) to backlog.
- 2026-12-16 02:50 — [ios] Figtree font: added @expo-google-fonts/figtree + expo-font, loaded in _layout (render waits for fonts), theme F map; fontWeight → fontFamily F[600/700/800], body text F[400].
- 2026-12-16 03:45 — [web] New look part 1: tokens → black (#0a0a0a bg, #141414 pane) + red accents (--o #e11d2e, --o2 #ff4d5a, --pk #a50d1c); color-scheme dark by default (data-theme=light still works for part 2); hero/illustration SVG stops and hover colors recolored.
- 2026-12-16 04:50 — [web] Light/Dark mode button in profile sheet; sets html[data-theme] (existing light-dark() vars), saved in localStorage anon.theme, dark default.
- 2026-12-16 05:50 — [ios] New look: theme.ts palette switched to web's dark black + red (#e11d2e/#ff4d5a/#a50d1c), light status bar, darker sheet scrim.
- 2026-12-16 07:55 — [both] Centered buttons: web buttons are inline-flex centered, .linkb justify-self center, .empty centered; iOS Pressables get alignItems center, login link alignSelf center, empty text centered.
- 2026-12-16 08:55 — [both] New chat: replaced the big gradient hero card with a round pencil (compose) button in the feed header that toggles a compact name + Create row (web: #newBtn/#newBox, aria-expanded, Esc closes; iOS: react-native-svg icon, autoFocus input). Bradley's request.
- 2026-12-16 09:55 — [web] Invite sheet part 1: invite() now opens a centered .sheet.invite dialog with the code in large type (#inviteCode, user-select all), Copy invite (clipboard + toast) and Done; Esc/backdrop close. Dropped obsolete iOS hero-gradient task; added Bradley's scheduled-send idea to Later.
- 2026-12-16 10:45 — [ios] Invite sheet part 2: chat header Invite opens a Modal with the code in large type (selectable), Copy invite (expo-clipboard, button reads "Invite copied") and Done; backdrop closes. Added Bradley's circles + trip planner/calendar ideas to Later.
- 2026-12-16 11:55 — Invite sheet QR (both): dependency-free QR encoder (byte mode, EC L, v1-4, mask 0) in `mobile/src/qr.ts`, same code inlined as `qr()`/`qrSvg()` in index.html; web renders an SVG, iOS a grid of Views. Verified decode with jsQR.
- 2026-12-16 12:50 — [web] Chat header ⋯ menu (`chatMenu()`): Test mode toggle (proxies #testBtn) + Invite friends; one document click listener closes it. Phone view no longer has to go back to the feed to toggle test mode.
- 2026-12-16 13:55 — [web] Report a message: ⋯ on others' bubbles (hover) + contextmenu opens a Report sheet with a quote; saves {chat, ts, at} to localStorage anon.reports (no reporter/sender ids); toast confirms.
- 2026-12-16 14:50 — [ios] Report a message: long-press others' bubbles opens a Report modal (quote, Report/Cancel) and a toast; reports kept in memory (chat + ts only) via report() in useStore.ts.
- 2026-12-16 16:45 — [web] Creator tools part 1: creator marked locally via localStorage anon.owned on create; ⋯ sheet gains "Delete for everyone" (soft delete: messages/{id}.update({deleted:true,text:''})); deleted messages render as an italic system line; messages now keep their doc _id.
