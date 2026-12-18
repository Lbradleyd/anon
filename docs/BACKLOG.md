# Backlog

The work queue for Anon. Hourly runs take the **first unchecked task** ("Bradley's requests" first, then "Up next"), build it, and check it off with the date. Check-in runs (8am and 8pm) rewrite "Up next" from the Roadmap in the Claude Doc.

Rules for tasks: each one is a whole feature or flow slice a user would notice (a new screen, a full flow, a plugin, a data-model change), roughly 200-600 changed lines, usually `[both]` so web and iOS move together. Each says what "done" looks like and which Roadmap milestone it serves. No lone cosmetic tweaks: fold them into the feature task for that screen. Front end only until Bradley asks for the backend.

## Bradley's requests
<!-- Review runs and hourly runs put requests from Bradley's emails here, newest last. Always done before "Up next". -->

## Up next
<!-- From the 2026-12-17 pm check-in email ("Next 11 hours"); the check-in couldn't push, so the 9:44pm build wrote them here. -->
- [ ] 3:44am `[both]` Share cards (R13): og tags + preview card for event links. Done when the event sheet shows the card on both apps.
- [ ] 4:44am `[both]` Polish: Messages + chat (R13), web phone vs iOS side by side. Done when they match item for item.
- [ ] 5:44am `[both]` Polish: Home + post thread (R13). Done when both match.
- [ ] 6:44am `[both]` Polish: Calendar + event sheets (R13). Done when both match.
- [ ] 7:44am `[both]` Polish: login, profile, + menu, empty states, dark and light (R13). Done when both match.

## Later (not until Bradley says)
- Scheduled send: queue a message to go out later so timing can't reveal the sender; delivered messages show a small clock icon (Bradley's idea 2026-12-16, "add to the doc for later").
- Circles: everyone has 3 circles (1 close friends, 2 community friends, 3 distant friends) and assigns friends to them (Bradley's idea 2026-12-16, "just an idea").
- Trip planner + scheduler like Partiful: a community calendar where friends post their trips so you can see who's away; creative invites made public to chosen circles (Bradley's idea 2026-12-16, "add to the doc for later").
- "Guess who said it" reveal game (after the game platform).
- Location-based communities ("local Reddit" of nearby groups and events).
- Backend: Firebase (Firestore + phone auth), security rules that keep aliases unlinkable, outside hosting, App Store builds.

## Done
- [x] 2026-12-18 `[both]` In town / Out of town (R12): Calendar "Who's around" replaces "Who's away": you + friends + anyone with a trip in the next 14 days, each "Out of town · back <day>" (red Away tag, sorted by soonest back), "In town · away <dates>" (Soon) or "In town"; "N in town · M out of town" summary; I'm away button and Delete on your own trip. Trips now carry the poster's uid so friends match by account. iOS sample: Jake away until Dec 25, Sam away soon.
- [x] 2026-12-18 `[both]` Leave me out of anonymous chats (R11): Profile switch "Leave me out of anonymous chats"; opted-out people are greyed ("Left out of anonymous chats") in Add people for On chats, marked "(left out)" and dropped at Create for new On chats (Create disabled if everyone picked is out; On disabled if you're out); an opted-out person opening an On chat gets a "You're left out of anonymous chats" card (Not now / Include me) instead of Join. Web `users/{uid}.noAnon`; iOS sample: Leo is opted out.
- [x] 2026-12-18 `[both]` Anonymous messages Off (R11): chats made with Allow anonymous messages Off show one Send (composer, poll sheet "Send poll", event sheet), header "anon off", no unlock badge or gate bar, join card "You'll send as <name>" with no Reroll, Chat info says Off; poll votes stay anonymous (counts only); anon sends refused in Off chats. iOS sample: Roommates is Off.
- [x] 2026-12-17 `[both]` Members by name + Add people; codes removed (R10): Messages has no code box; Chat info lists Members · N by name (You first, then A-Z, "created it" tag, never linked to secret names) with Add people (the New chat picker in add mode, people already in hidden, Add · N → they see it in Messages); Invite sheet is now "Share invite link" (link + QR, no code).
- [x] 2026-12-17 `[both]` New chat people picker (Roadmap 10+11): pencil / + → New chat opens a picker (Friends, Friends of friends with "Friend of Maya", search, removable chips, Next · N) → Name your chat + Allow anonymous messages On / Off (no default; Create disabled until both); picked people see the chat in Messages as "New · <name> added you · tap to join" and a "<name> added you to <chat>" banner on the join card. iOS sample: Maya added you to "Cabin weekend".
- [x] 2026-12-17 `[both]` Accounts + add friends (Roadmap 10, task 1): + menu → New friend opens Add friends (search by name or 10-digit number, Requests with Add back / ignore, People you may know with "N mutual friends"), Profile → Friends · N list with Remove; friendships are mutual (web `users/{uid}` docs with who you added + a hashed number, never the number; red dot on your profile icon for new requests). iOS: sample people graph, requests accepted after a moment.
- [x] 2026-12-17 `[both]` Floating + menu (Roadmap 11, part 3): round red + button bottom right on Calendar, Home and Messages (in the side rail on wide web) opens Create — New post (focuses the Home composer), New chat (opens the name row), New event (Calendar's New event sheet), New friend (placeholder sheet); Calendar header "+ Event" removed. Also: iOS named avatars on the red gradient like web, Home reply count icon now visible on web (was hidden by the chat `.rep` style) with the same bubble icon on iOS, desktop Test mode pill no longer wraps.
- [x] 2026-12-17 `[both]` Message storage in page docs (Roadmap 11, part 2): new messages go into `chats/{id}/pages/{n}` (up to 100 each); reactions, poll votes, reports, delete and close update the message inside its page; old per-message docs still load and merge by time; Chat info shows "N messages · stored in M docs". iOS Book club now stored as 5 pages.
- [x] 2026-12-17 `[both]` Message paging (Roadmap 11, part 1): chats open on the newest 50 messages; scrolling to the top or "Load earlier messages" loads 50 more and keeps your place, "This is the start of <chat>" once everything is loaded; day dividers (Today / Yesterday / weekday / date); a "↓ Latest" / "↓ N new messages" pill while reading older messages. iOS sample "Book club" chat with 500 messages.
- [x] 2026-12-17 `[both]` Plans on Home (Roadmap 10, part 3): "Plans" cards between Home posts for trips posted / calendars shared in the last 7 days ("✈️ Maya is away Dec 20-27", "🗓️ Sam shared their calendar with Friends"), filtered by the Home circle; tap opens Calendar on that day. Trips now pick Friends / Community ("Show to").
- [x] 2026-12-17 `[both]` Find a day (Roadmap 10, part 2): Calendar "🔎 Find a day" sheet (Friends / Community, start date, 1-4 weeks); each day shows "N of M free" with a free bar from shared calendars' busy days + trips, best days first; tap a day → New event prefilled with that date and circle.
- [x] 2026-12-17 `[both]` Shared calendars (Roadmap 10, part 1): Calendar "Shared calendars" section with Share mine / Edit mine sheet (Friends or Community, tap busy days on a small month grid, Stop sharing); friends' busy-day count on each grid day, your busy days outlined, tapped day lists who is busy. Only "Busy" is shared, never what the plan is.
- [x] 2026-12-17 `[both]` Events on Home + "Would you go?" (Roadmap 9, part 3): upcoming events open to your circle show as cover cards between Home posts (one after every second post, max 4) with Going / Maybe / Can't; composer "🙋 Would you go?" posts an interest check (Ask as Anon / Ask as me) with I'd go / Not for me counts only; whoever asked can "Make it an event" (prefilled) and the post then shows the event.
- [x] 2026-12-17 `[both]` Event cards in chats (Roadmap 9, part 2): composer + menu → "📅 Event" (pick an upcoming event or make one, then Send as Anon / Send as me); card bubble with cover, date, place and Going / Maybe / Can't sharing Calendar's counts; tap opens it on Calendar.
- [x] 2026-12-17 `[both]` Partiful-style event pages (Roadmap 9, part 1): 6 cover themes picked when making an event (gradient + emoji banner, emoji on event rows and chips), guest list in the event sheet (named RSVPs with a face, everyone else as one "+N anon" row), Share link (`<artifact>#event-<id>` on web, `anon://event/<id>` on iOS) that opens the event on Calendar, after login if needed. Also: web toasts no longer stack.
- [x] 2026-12-17 `[both]` Phone login page: logged-out users see only the login — intro (what Anon is + Calendar / Home / Messages) → +1 number → 6-digit code (preview code on screen, auto-verify, wrong-code errors with 5 tries, 30 s resend timer + Resend code) → first name → lands on Home (or the invited chat).
- [x] 2026-12-17 `[both]` Three pages, part 4 — link a post to an event: composer "📅 Event" (pick an upcoming event or make one), event chip on posts + thread with date, place and a Going toggle, tap opens the event on Calendar. Also fixed Bradley's 9:16am report ("top bar staying in the middle of the screen when I scroll"): web Home/Calendar/thread headers now sit outside the scroll area (no sticky header).
- [x] 2026-12-17 `[both]` Three pages, part 3 — Calendar page: month grid with prev/next, event dots and striped "away" days, tap a day for its plans, Upcoming list, + Event sheet (title, date/time, place, Friends/Community, Host as Anon / Host as me), event sheet with RSVP Going / Maybe / Can't (counts; name only if "Show my name"), "I'm away" trips + Who's away list, delete your own.
- [x] 2026-12-17 `[both]` Three pages, part 2 — Home feed social: tap a post → reply thread with Anon / Me composer (anon replies get one alias per post, named replies only the name), reply counts on cards, Report post sheet (count only), "Posting to" circle picker sheet that remembers your choice.
- [x] 2026-12-17 `[both]` Three pages, part 1 — app shell + Home feed (Bradley 2026-12-16 10:24pm): bottom tab bar Calendar · Home · Messages (Home in the middle and the landing tab; side rail on wide web), Twitter-like text posts on Home with Post as Anon / Post as me, Friends / Community circles (filter + audience per post), likes as counts only, delete your own post; Calendar tab shows the month and what's coming next.
- [x] 2026-12-17 `[both]` Polish sweep: chat screen on phones: header title + subtitle on one line each (ellipsis), round person-plus Invite button; composer on one row (+, message, Anon, Me); empty states for feed and chat, error states for unreachable storage / failed message load / chat not found, each with a next-step button.
- [x] 2026-12-17 `[both]` Join by link: invite links (`<artifact>#join-<code>`, `?join=` also works) open straight on the join card with a "You're invited to <chat>" banner + Reroll; invite sheet shows the link, QR of the link, Copy link / Copy code; iOS Share link opens the share sheet and `anon://join/<code>` deep-links to the join card; join boxes accept pasted links.
- [x] 2026-12-17 `[both]` Safety complete: send rate limit (5 per 10 s, calm inline countdown above the composer); creator's Reports list in Chat info (quote + report count + alias/name, Delete / Mute alias / Dismiss), never who reported.
- [x] 2026-12-17 `[both]` Chat info screen: tap the chat title (or ⋯ → Chat info) for member count + gate progress bar, your alias + avatar, Invite, Rename (creator only), Leave chat (asks first, removes the chat from your feed); iOS gets the ⋯ menu (Test mode, Invite, Chat info).
- [x] 2026-12-17 `[both]` Polls, part 2: one vote per alias, change or take back your vote, counts + bars only (never who voted), poll author or chat creator can close a poll.
- [x] 2026-12-16 `[both]` Game platform + polls, part 1: message-type registry (text, poll, placeholder for unknown) on web and iOS; + button in the composer opens a Poll sheet (question + 2-4 options, Send as Anon / Send as me); poll card bubble.
- [x] 2026-12-16 `[both]` Live feed: Live dot on feed cards, anonymous "someone is typing…" (web via room presence, iOS simulated), "N here now" in the chat header, iOS unread pills + bold titles cleared on open, feed sorted by latest activity.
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
