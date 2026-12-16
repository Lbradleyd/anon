# Backlog

The work queue for Anon. Hourly runs take the **first unchecked task in "Up next"**, build it, and check it off with the date and commit. Review runs (6am and 3pm) reorder the list, research and add tasks, and move Bradley's email requests to the top.

Rules for tasks: each one is small enough for one run (roughly ≤150 changed lines), says which app it touches (`[web]`, `[ios]`, `[both]`), and has a clear "done when". Front end only until Bradley asks for the backend.

## Bradley's requests
<!-- Review runs and hourly runs put requests from Bradley's emails here, newest last. Always done before "Up next". -->

## Up next
- [ ] `[ios]` Phone login screen like the web: +1 number with live (801) 555-0123 formatting → 6-digit code → first name. UI only. Done when: first launch shows it and the name feeds "Send as me".
- [ ] `[ios]` Profile sheet from the user icon: initial on orange→pink gradient, masked number, Edit name, Log out. Done when: tapping the icon opens it.
- [ ] `[ios]` Join card with Reroll before entering a chat you haven't joined. Done when: "Join chat" with a code shows the alias + avatar and Reroll works.
- [ ] `[ios]` Load Sora + Inter fonts (expo-font / @expo-google-fonts) and use them for headings/body. Done when: screenshots show Sora headings.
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
