# anon
Social communication & coordination app that allows for planning and anonymous communication within smaller circles.

## What it is
Anon is a website-first group chat for friend groups. Everyone in a chat gets a fresh random alias and avatar, so people can say what they really think. Messages go out with **Send as Anon** (per-chat alias) or **Send as me** (your name). Anonymous sending unlocks once a chat has 5 members.

- **Live site (private while testing):** https://claude.ai/artifact/9S6vo5sqSKc4ayAFgsWoSQ
- **MVP plan doc:** https://claude.ai/artifact/1UDiiqUqQXTzHJGLj5d5SN (a copy is in [`docs/MVP.md`](docs/MVP.md))

## Repo layout
| Path | What it is |
| --- | --- |
| `index.html` | The whole app: one self-contained HTML page (HTML + CSS + JS). |
| `docs/MVP.md` | Snapshot of the MVP plan doc: concept, features, anonymity mechanics, build plan, ideas, needs work, build log. |
| `docs/BACKLOG.md` | The work queue: Bradley's requests, then small tasks in order. |
| `docs/CHANGELOG.md` | One line per build run. |
| `mobile/` | The iOS app (Expo / React Native). See [`mobile/README.md`](mobile/README.md) to run it on your iPhone with Expo Go. |
| `CLAUDE.md` | How the scheduled build runs work on this repo. |

## How it runs
The page is hosted as a Claude artifact. It uses the artifact `db` capability (`window.claude.use('db')`) for shared storage:

```
chats/{chatId}                     { name, createdAt, members, lastText, lastWho, lastTs }
chats/{chatId}/members/{memberId}  { alias, seed, joinedAt }
chats/{chatId}/messages/{msgId}    anon:  { type, mode:"anon",  text, ts, aid, alias, seed }
                                   named: { type, mode:"named", text, ts, name, local }
```

An anonymous message never carries the sender's name, and a named one never carries the alias. Accounts are the viewer's Claude sign-in (`user.id()`), so they work on any device. The phone number is used only for friend search and is stored as a hash; there is no SMS code step.

Opened outside claude.ai, the page loads but shows "Chat storage is unavailable", because `db` exists only inside Claude.

## Status
Done: feed, chat screen, create/join by code, aliases + SVG avatars, shared messages, two send buttons, 5-member gate with test mode, phone login UI and profile sheet.
Next: report/remove messages, live presence, unread counts, game plugin platform. See the build plan in `docs/MVP.md`.
