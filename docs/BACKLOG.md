# Backlog

The work queue for Anon. Hourly runs take the **first unchecked task in "Up next"**, build it, and check it off with the date and commit. Review runs (6am and 3pm) reorder the list, research and add tasks, and move Bradley's email requests to the top.

Rules for tasks: each one is small enough for one run (roughly ≤150 changed lines), says which app it touches (`[web]`, `[ios]`, `[both]`), and has a clear "done when". Front end only until Bradley asks for the backend.

## Bradley's requests
<!-- Review runs and hourly runs put requests from Bradley's emails here, newest last. Always done before "Up next". -->
- [ ] `[ios]` Font like Spotify's: load Figtree (@expo-google-fonts/figtree) for headings + body, matching web (email 2026-12-15 10:06 PM). Done when: tsc passes and screens use Figtree.
- [ ] `[web]` New look, part 1: black main color with red accents (dark default), replacing orange/pink tokens; make it sleek (email 2026-12-15). Done when: web uses black + red everywhere.
- [ ] `[web]` New look, part 2: light mode (white main, red accents) toggle in the profile sheet. Done when: toggle switches themes.
- [ ] `[ios]` New look: black main + red accents, matching web. Done when: tsc passes and screens match web.
- [ ] `[both]` Center buttons that sit off-center (login steps, join card, empty states) (email 2026-12-15). Done when: primary buttons are centered on both apps.

## Up next
- [ ] `[ios]` Hero card orange→pink gradient (expo-linear-gradient). Done when: hero matches the web gradient.
- [ ] `[both]` Invite sheet: shows the join code big, Copy button, and a QR code of the code (idea 2026-12-15, Proposed). Done when: Invite opens it on both apps.
- [ ] `[web]` Phone layout: Test mode toggle reachable inside a chat (move to chat header menu). Done when: phone view can toggle test mode without going back.
- [ ] `[both]` Report a message (long-press / hover menu → Report) with a confirmation toast. Front end only: store the report locally. Done when: report flow works on both.
- [ ] `[both]` Creator tools: creator can delete a message or mute an alias (hides that alias's messages for everyone in the local/db store). Done when: creator sees the tools, others don't.
- [ ] `[both]` Anonymous reactions: tap-and-hold a bubble for 6 emoji; show counts only, never who (idea 2026-12-15, Proposed).
- [ ] `[both]` Unread counts on feed cards (track last-read timestamp per chat locally).
- [ ] `[web]` Live presence: "Live" dot on feed cards + anonymous "someone is typing" line (room capability).
- [ ] `[both]` Game platform: plugin interface on the message `type` registry + a test "poll" plugin.
- [ ] `[web]` Message storage: batch messages into page docs so a chat can't hit the 25,000-document cap.
- [ ] `[both]` Polish pass: empty states, spacing, dark mode check, share-card thumbnail.

## Later (not until Bradley says)
- "Guess who said it" reveal game (after the game platform).
- Location-based communities ("local Reddit" of nearby groups and events).
- Backend: Firebase (Firestore + phone auth), security rules that keep aliases unlinkable, outside hosting, App Store builds.

## Done
- [x] 2026-12-15 `[web]` v1: feed, chat, create/join by code, aliases + avatars, db messages, two send buttons, 5-member gate + test mode.
- [x] 2026-12-15 `[web]` Phone login UI + profile sheet.
- [x] 2026-12-15 `[ios]` Expo app started: feed + chat screens, avatars, two send buttons, gate + test mode, sample data.
- [x] 2026-12-15 `[ios]` Phone login screen: +1 number with live formatting → 6-digit code → first name (feeds "Send as me").
- [x] 2026-12-15 `[ios]` Profile sheet from the user icon: initial on orange→pink gradient, masked number, Edit name, Log out.
- [x] 2026-12-16 `[ios]` Join card with Reroll before entering a chat you haven't joined (try code `fridaynight`).
- [x] 2026-12-16 `[web]` Font like Spotify's: Sora + Inter → Figtree (Bradley's request).
