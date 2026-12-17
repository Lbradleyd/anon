# Backlog

The work queue for Anon. Hourly runs take the **first unchecked task** ("Bradley's requests" first, then "Up next"), build it, and check it off with the date. Check-in runs (8am and 8pm) rewrite "Up next" from the Roadmap in the Claude Doc.

Rules for tasks: each one is a whole feature or flow slice a user would notice (a new screen, a full flow, a plugin, a data-model change), roughly 200-600 changed lines, usually `[both]` so web and iOS move together. Each says what "done" looks like and which Roadmap milestone it serves. No lone cosmetic tweaks: fold them into the feature task for that screen. Front end only until Bradley asks for the backend.

## Bradley's requests
<!-- Review runs and hourly runs put requests from Bradley's emails here, newest last. Always done before "Up next". -->

## Up next
- [ ] `[both]` **Live feed** (Roadmap 2): iOS unread counts (gradient pill + bold title, cleared on open, matching web); a Live dot on feed cards when someone is in the chat; an anonymous "someone is typing…" line in the chat (web via the room capability, iOS simulated from the sample store); feed sorted by latest activity. Done when: with two browser tabs in one chat, typing in one shows "someone is typing…" in the other with no name, the feed card shows Live, and unread pills behave the same on web and iOS.
- [ ] `[both]` **Game platform + polls, part 1** (Roadmap 3): a message-type registry (`text`, `poll`, placeholder for unknown types) with the same shape on web and iOS; a + button in the composer with "Poll" that posts a question with 2-4 options; a poll card bubble. Done when: a poll can be posted anonymously or named and renders as a card on both apps.
- [ ] `[both]` **Polls, part 2** (Roadmap 3): one vote per alias, change your vote, counts and bars only (never who voted), creator can close a poll. Done when: votes from two tabs add up correctly and nothing in the stored vote links to a member id.
- [ ] `[both]` **Chat info screen** (Roadmap 4): tap the chat title → member count and gate progress, your alias + avatar, Invite, Rename (creator only), Leave chat; iOS gets the ⋯ menu (Test mode + Invite) matching web. Done when: every item works on both apps and leaving removes the chat from your feed.
- [ ] `[both]` **Safety complete** (Roadmap 5): send rate limit (about 5 messages per 10 seconds, calm inline notice); a Reports list in chat info for the creator (quote + report count, delete or mute from there). Done when: rapid sending is held back on both apps and the creator can act on a report without learning who sent it.
- [ ] `[both]` **Join by link** (Roadmap 6): web invite link (`?join=<code>`) that opens straight into the join card with Reroll; iOS share sheet sends that link. Done when: opening the link in a fresh browser lands on the join card for that chat.
- [ ] `[both]` **Polish sweep: chat screen on phones** (Roadmap 7): header title on one line with truncation, composer on one row with both send buttons, empty and error states on feed and chat. Done when: 390px-wide screenshots show no wrapping in the header or composer on either app.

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
