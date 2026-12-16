# Anonymous friend group chat app MVP

Dec 15, 2026 · @Bradley Dickson

## Concept and core value proposition

A website-first group chat where a friend group talks anonymously: everyone in a chat gets a fresh random name and avatar, so people say what they really think without it sticking to them.

- **Core promise:** you know who is in the room, not who said what.
- **New identity per chat:** a name like "Velvet Otter" in one chat never links to your name in another.
- **Big groups only:** a chat unlocks at 5 members (target 5–10+), so no one can be guessed by elimination.
- **Zero friction:** open an invite link, get a name, start talking; no app install.
- **Feel:** clean, playful, orange-led, closer to a dating or party app than a work tool.

## Target users and core use cases

Primary users are adult (18+) friend groups of 5–30 people who already know each other: college friends, roommates, teams, extended friend circles.

| Use case | Example |
| --- | --- |
| Honest opinions | "Rate the trip plan" or "Be honest, should he propose?" |
| Hot takes and confessions | Low-stakes secrets and unpopular opinions |
| Group decisions | Where to eat or travel without the loudest voice winning |
| Games and banter | Guess-who-said-it, roast night, weekly prompts |
| Feedback on each other | Kind, anonymous compliments or advice |

Not for: strangers meeting each other, dating, or anyone under 18.

## MVP feature set

The app is called **Anon**. The MVP has two main screens: a home feed that sends you into chats, and the chat screen, where people spend their time.

| Feature | MVP behaviour |
| --- | --- |
| Home feed | Your chats as cards: name, last message preview, unread count, member count, a Live dot when people are in it now, and a "3/5 to unlock" badge below the minimum. "Start a chat" button at the top. |
| Chat screen | Message bubbles, yours on the right; anonymous bubbles show alias + avatar. Composer has two send buttons: **Send as Anon** (orange, primary) and **Send as me** (outline). Named messages carry a small "named" tag. |
| Create and invite | Name the chat, get an invite link, share it. Opening the link joins you and rolls your alias. |
| Anonymous identity | New alias + avatar per chat; one reroll before your first message. |
| Member gate | Anonymous sending unlocks at 5 members. |
| Safety | Report a message; creator removes messages or mutes an alias; send rate limit. |
| Game slot | Every message has a `type`. MVP handles `text` and renders a placeholder for `game`, so game plugins can be added later without changing the chat. |

**Later, not MVP:** "Guess who said it" and other games, reactions, images/GIFs, push notifications, native apps.

## Anonymity mechanics

An anonymous message carries only a per-chat alias; nothing in it links to a person or to that person's named messages.

```
members/{chatId}/{memberId}   { alias, avatarSeed, color, joinedAt }
messages/{chatId}/{msgId}     { type, mode: "anon"|"named", text, ts,
                                anon:  aliasId  (never memberId)
                                named: displayName }
```

- **Alias:** adjective + animal from two word lists (\~100 x 100), unique within the chat; avatar is an SVG drawn from `avatarSeed`. The browser keeps its `memberId` and `aliasId` per chat in local storage.
- **Two send buttons, two keys:** anon messages store `aliasId`, named ones store `displayName`. The two are never written together, so a single "Send as me" can't unmask your alias.
- **Group gate:** under 5 members, Send as Anon is disabled ("2 more to unlock"); Send as me still works. If a chat drops below 5, anon sending pauses again.
- **Leak guards:** timestamps shown to the minute; "someone is typing" never names who; no IP or device data in messages; aliases are never reused across chats.
- **Known limit:** in a small, quiet chat, timing and writing style can still give people away. The 5-member gate reduces this; it can't remove it.
- **Moderation without unmasking:** reports point at `msgId`; the creator can delete it or mute that `aliasId` without learning who it is.

## Website build plan

One task per run. Coding started 2026-12-15 at Bradley's request; the remaining outline sections get written as the code that needs them is built.

1. Visual foundation, home feed, chat screen, create/join by code, per-chat alias + avatar, shared messages, two send buttons, 5-member gate (with test mode) ✅
2. Report a message + creator removes message / mutes an alias
3. Live presence: "Live" dot on feed cards and an anonymous "someone is typing" line (room capability)
4. Unread counts on feed cards
5. Game platform: plugin interface on the message `type` registry, plus a test plugin
6. Message storage: batch messages into page docs so a chat can't hit the 25,000-document cap
7. Polish and mobile pass; thumbnail for the share card

## Ideas

- 2026-12-15 — "Guess who said it" reveal game: the group votes on who wrote a message; the author can choose to reveal (never automatic) — Later (Bradley: down the line; build the game platform first)
- 2026-12-15 — Anonymous reactions: tap-and-hold a bubble to add one of 6 emoji; only counts show, never who reacted — Proposed
- 2026-12-15 — Bradley's vision: Anon grows into location-based communities, a "local Reddit" of nearby friend groups and events, anonymous within each group — Later
- 2026-12-15 — Invite QR code: the Invite button also shows a QR of the join code so friends can scan it in person — Proposed

## Needs work

- Bradley: Tech stack section must detail the game-plugin platform (message `type` registry, plugin interface), not individual games.
- Bradley: be more technical with code details in each section.
- Phone login is UI only: any 6-digit code passes, and `anon.user` lives in localStorage. Real SMS verification and server-side accounts come later.
- Phone layout: the Test mode toggle sits in the feed header, so inside a chat it's only reachable through the "Try it now" link.

## Build log

- Website: https://claude.ai/artifact/9S6vo5sqSKc4ayAFgsWoSQ
- 2026-12-15 — Filled MVP feature set (name Anon, home feed + chat screen, two send buttons, game slot) and Anonymity mechanics (data model, alias vs named keys, 5-member gate); next: User flows, Safety; issues: none.
- 2026-12-15 — Built Task 1 and published Anon v1: feed, chat, create/join by code, aliases + SVG avatars, db messages, Send as Anon / Send as me, 5-member gate with test mode; next: Task 2 report/remove; issues: chat list is per browser (localStorage), named sender is a typed name (not verified), one db doc per message.
- 2026-12-15 — Bradley's request: added a phone login screen (3 steps: +1 number with live (801) 555-0123 formatting → 6-digit code with `autocomplete=one-time-code` → first name) and a user icon (initial on an orange→pink gradient) in the feed header that opens a profile sheet (masked number, Edit name, Log out). Technical: `gate()` builds a full-screen overlay; `user={phone,name,since}` is kept in localStorage only and never written to db, so chats can't see a phone number; the name feeds Send as me. Next: anonymous reactions (Proposed), then Task 2 report/remove. Issues: login is UI only (no SMS).
