# Backlog

The work queue for Anon. Hourly runs take the **first unchecked task in "Up next"**, build it, and check it off with the date and commit. Review runs (6am and 3pm) reorder the list, research and add tasks, and move Bradley's email requests to the top.

Rules for tasks: each one is small enough for one run (roughly ≤150 changed lines), says which app it touches (`[web]`, `[ios]`, `[both]`), and has a clear "done when". Front end only until Bradley asks for the backend.

## Bradley's requests
<!-- Review runs and hourly runs put requests from Bradley's emails here, newest last. Always done before "Up next". -->

## Up next
- [ ] `[ios]` Unread counts, part 2: gradient count pill + bold title on feed cards, cleared on open, matching web.
- [ ] `[web]` Live presence: "Live" dot on feed cards + anonymous "someone is typing" line (room capability).
- [ ] `[both]` Game platform: plugin interface on the message `type` registry + a test "poll" plugin.
- [ ] `[web]` Message storage: batch messages into page docs so a chat can't hit the 25,000-document cap.
- [ ] `[both]` Polish pass: empty states, spacing, dark mode check, share-card thumbnail.

## Later (not until Bradley says)
- Scheduled send: queue a message to go out later so timing can't reveal the sender; delivered messages show a small clock icon (Bradley's idea 2026-12-16, "add to the doc for later").
- Circles: everyone has 3 circles (1 close friends, 2 community friends, 3 distant friends) and assigns friends to them (Bradley's idea 2026-12-16, "just an idea").
- Trip planner + scheduler like Partiful: a community calendar where friends post their trips so you can see who's away; creative invites made public to chosen circles (Bradley's idea 2026-12-16, "add to the doc for later").
- "Guess who said it" reveal game (after the game platform).
- Location-based communities ("local Reddit" of nearby groups and events).
- Backend: Firebase (Firestore + phone auth), security rules that keep aliases unlinkable, outside hosting, App Store builds.

## Done
- [x] 2026-12-16 `[web]` Unread counts, part 1: chat doc keeps a message `count`; this browser stores last-read count/ts per chat; feed cards show a gradient count pill + bold title, cleared on open.
- [x] 2026-12-16 `[ios]` Anonymous reactions, part 2: long-press sheet gets the 6-emoji row; count pills under bubbles, tap to toggle, matching web.
- [x] 2026-12-16 `[web]` Anonymous reactions, part 1: ⋯ / right-click / long-press sheet opens with 6 emoji; count pills under bubbles (counts only, never who), tap to toggle.
- [x] 2026-12-16 `[ios]` Creator tools, part 3: delete for everyone + mute alias in the long-press sheet, matching web.
- [x] 2026-12-16 `[web]` Creator tools, part 2: creator can mute/unmute an alias from the message sheet; that alias's anon messages are hidden for everyone (creator sees them dimmed with a "muted" tag).
- [x] 2026-12-16 `[web]` Creator tools, part 1: the chat's creator gets "Delete for everyone" in the ⋯ message sheet; removed messages show "Message removed by the chat creator".
- [x] 2026-12-16 `[ios]` Report a message, part 2: long-press a bubble → Report sheet (quote + Report/Cancel) → toast; stored in memory, matching web.
- [x] 2026-12-16 `[web]` Report a message, part 1: hover ⋯ / right-click / long-press a bubble → Report sheet → toast; stored in this browser.
- [x] 2026-12-16 `[web]` Phone layout: Test mode toggle reachable inside a chat via the ⋯ chat header menu.
- [x] 2026-12-16 `[both]` Invite sheet, part 3: QR code of the join code in the sheet on both.
- [x] 2026-12-16 `[ios]` Invite sheet, part 2: Invite opens a sheet with the code big, Copy invite and Done, matching web.
- [x] 2026-12-16 `[web]` Invite sheet, part 1: Invite opens a sheet with the code big, Copy invite and Done.
- [x] 2026-12-16 `[ios]` Hero card gradient: dropped, the hero card was removed by the compact new-chat change.
- [x] 2026-12-16 `[both]` Compact "new chat" button like Messenger/WhatsApp: pencil icon in the header opens a small name row; big hero card removed (Bradley's request).
- [x] 2026-12-16 `[both]` Center buttons that sat off-center: login steps, join card, empty states (Bradley's request).
- [x] 2026-12-16 `[ios]` New look: black main + red accents, matching web (Bradley's request).
- [x] 2026-12-16 `[web]` New look, part 2: light mode toggle in the profile sheet (Bradley's request).
- [x] 2026-12-16 `[web]` New look, part 1: black main + red accents, dark by default (Bradley's request).
- [x] 2026-12-15 `[web]` v1: feed, chat, create/join by code, aliases + avatars, db messages, two send buttons, 5-member gate + test mode.
- [x] 2026-12-15 `[web]` Phone login UI + profile sheet.
- [x] 2026-12-15 `[ios]` Expo app started: feed + chat screens, avatars, two send buttons, gate + test mode, sample data.
- [x] 2026-12-15 `[ios]` Phone login screen: +1 number with live formatting → 6-digit code → first name (feeds "Send as me").
- [x] 2026-12-15 `[ios]` Profile sheet from the user icon: initial on orange→pink gradient, masked number, Edit name, Log out.
- [x] 2026-12-16 `[ios]` Join card with Reroll before entering a chat you haven't joined (try code `fridaynight`).
- [x] 2026-12-16 `[web]` Font like Spotify's: Sora + Inter → Figtree (Bradley's request).
- [x] 2026-12-16 `[ios]` Font like Spotify's: Figtree for headings + body, matching web (Bradley's request).
