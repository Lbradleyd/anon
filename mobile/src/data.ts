// Front-end only: an in-memory store with sample chats, so screens can be built and
// screenshotted before the real backend exists. The shape mirrors the web app's db:
//   chat    { id, name, members, lastText, lastWho, lastTs }
//   member  { mid, alias, seed }            (this device's identity in that chat)
//   message anon:  { type, mode:'anon',  text, ts, aid, alias, seed }
//           named: { type, mode:'named', text, ts, name, mine }
//   type 'text' uses text; type 'poll' adds q + opts (2-4) and keeps text = q as a preview (see src/messages.tsx); polls keep v (vote count per option) + closed, never who voted
// Anon messages never carry a name; named ones never carry an alias.

const ADJ = 'Velvet Neon Sunny Cosmic Quiet Spicy Lucky Fuzzy Brave Sly Mellow Zesty Rogue Misty Golden Turbo Witty Bold Chill Wild Lunar Pixel Toasty Swift Jolly Snowy Crispy Breezy Sneaky Dapper'.split(' ');
const ANI = 'Otter Fox Panda Moose Falcon Koala Badger Lynx Gecko Walrus Puffin Bison Narwhal Raccoon Heron Yak Ferret Mantis Llama Orca Ibis Quokka Tapir Coyote Marmot Owl Wombat Hare Newt Crane'.split(' ');
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export const roll = () => ({ alias: pick(ADJ) + ' ' + pick(ANI), seed: Math.floor(Math.random() * 1e6) });
// Invite links open the web app straight on the join card (claude.ai passes only a plain #name, so #join-<code>).
// The iOS app also opens anon://join/<code> (src/app/join/[code].tsx).
export const WEB = 'https://claude.ai/artifact/9S6vo5sqSKc4ayAFgsWoSQ';
export const linkOf = (code: string) => `${WEB}#join-${code}`;
// Event links: web opens <artifact>#event-<id>; iOS opens anon://event/<id> (src/app/event/[id].tsx).
export const evLink = (id: string) => `${WEB}#event-${id}`;
// Share cards: finds an event link (<artifact>#event-<id> or anon://event/<id>) in message / post text so it unfurls into a preview card (web's evIdIn).
export const evIdIn = (t?: string) => {
  const m = String(t || '').match(/(?:#event-|anon:\/\/event\/)([A-Za-z0-9_-]{4,40})/);
  return m ? m[1] : null;
};
// Pulls the code out of a pasted invite link (#join-x, ?join=x, /join/x, #c-x) or returns the text as typed.
export const codeIn = (t: string) => {
  const m = t.trim().match(/(?:#join-|[?&]join=|\/join\/|#c-)([a-z0-9]{4,24})/i);
  return (m ? m[1] : t).trim().toLowerCase();
};
export const rid = (n: number) => Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');

// count = messages ever sent (drives unread pills); here = other people in the chat right now (simulated live presence).
export type Chat = { id: string; name: string; members: number; lastText?: string; lastWho?: string; lastTs?: number; createdAt: number; owner?: boolean; muted?: string[]; count?: number; here?: number; people?: string[]; anon?: boolean; addedBy?: string };
// people = who the creator picked (ids from store.people); anon = Allow anonymous messages (On/Off, picked when made);
// addedBy = a friend added you (shows in Messages with "tap to join" until you join). Same as web's chats/{id} + users/{you}/chats/{id}.
export type Me = { mid: string; alias: string; seed: number };
export type MsgType = 'text' | 'poll' | 'event' | (string & {});
export type Msg = { id: string; type: MsgType; q?: string; opts?: string[]; ev?: string; title?: string; mode: 'anon' | 'named'; text: string; ts: number; aid?: string; alias?: string; seed?: number; name?: string; mine?: boolean; deleted?: boolean; rx?: Record<string, number>; v?: number[]; closed?: boolean; reports?: number; reviewed?: boolean };

// Home feed posts (Twitter-like, text only). Anon posts carry a one-off alias + seed and never a name;
// named posts carry only the name. likes is a count only, never who.
export type Circle = 'friends' | 'community';
export type Post = { id: string; text: string; ts: number; mode: 'anon' | 'named'; circle: Circle; likes: number; alias?: string; seed?: number; name?: string; mine?: boolean; replies?: number; reports?: number; event?: string; kind?: 'idea'; idea?: Idea; yes?: number; no?: number; made?: string };
// "Would you go?" interest check (web's ideaBox): counts only; `made` is the event it turned into.
export type Idea = { title: string; when: string; place: string };
// Replies on a post: anon replies carry their own alias + seed (one per post per device, never a name);
// named replies carry only the name.
export type Reply = { id: string; text: string; ts: number; mode: 'anon' | 'named'; alias?: string; seed?: number; name?: string; mine?: boolean; reports?: number };

// Calendar events (like Partiful). Hosted as Anon: alias + seed, never a name; hosted as me: name only.
// RSVPs are counts (going/maybe/cant); a name goes into names[k] only when the person chose "Show my name".
export type Rsvp = 'going' | 'maybe' | 'cant';
// Partiful-style covers, same keys + colors as web's COVERS. Old events without one show party.
export type Cover = 'party' | 'outdoors' | 'food' | 'movie' | 'music' | 'chill';
export const COVERS: Record<Cover, [string, string, string, string]> = {
  party: ['🎉', 'Party', '#e11d2e', '#3a0610'],
  outdoors: ['🎿', 'Outdoors', '#ff4d5a', '#16233f'],
  food: ['🌮', 'Food', '#ff7a45', '#7a0b18'],
  movie: ['🍿', 'Movie night', '#a50d1c', '#0a0a0a'],
  music: ['🎶', 'Music', '#ff4d5a', '#4a1450'],
  chill: ['☕', 'Chill', '#c2410c', '#1c1917'],
};
export const cov = (e?: { cover?: Cover } | null) => COVERS[e?.cover || 'party'] || COVERS.party;
export type Ev = { id: string; title: string; start: number; place: string; circle: Circle; cover?: Cover; ts: number; mode: 'anon' | 'named'; alias?: string; seed?: number; name?: string; going: number; maybe: number; cant: number; names: Record<Rsvp, string[]>; mine?: boolean; edited?: number };
// "I'm away" trips: always named so friends can plan around each other. from/to are YYYY-MM-DD.
export type Trip = { id: string; name: string; uid?: string; from: string; to: string; place: string; circle?: Circle; ts: number; mine?: boolean };
// Shared calendars: always named (like trips) and only "Busy" days, never what the plan is. busy holds YYYY-MM-DD keys.
export type Cal = { id: string; name: string; circle: Circle; busy: string[]; ts: number; mine?: boolean };
export const pad2 = (n: number) => String(n).padStart(2, '0');
export const dkey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };

const now = Date.now();
const at = (days: number, h: number) => { const d = new Date(now); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return d.getTime(); };
// "Book club": a long sample chat (500 messages over the past 12 days) so message paging and day dividers can be tried.
const BOOK_LINES = ['ok who actually finished it', 'chapter 9 broke me', 'no spoilers please I am on page 80', 'the ending was rushed, fight me', 'can we pick something shorter next time', 'I listened to the audiobook at 2x, counts', 'the dog was the best character', 'unpopular opinion: the narrator is lying', 'wine or snacks this time?', 'I will bring the snacks', 'same time thursday?', 'honestly I skimmed the middle', 'that twist!!', 'I called it on page 40', 'next pick should be a thriller', 'vote for a memoir', 'my copy has coffee stains now', 'who has the library copy', 'I cried on the train', 'the sister was so annoying', 'love the cover though', 'this is the best one we have read'];
const BOOK_ANON: [string, string, number][] = [['b1', 'Misty Lynx', 2210], ['b2', 'Golden Tapir', 845], ['b3', 'Witty Orca', 6120], ['b4', 'Fuzzy Ibis', 3377]];
const BOOK_NAMES = ['Maya', 'Sam', 'Jake'];
const bookMsgs = (): Msg[] =>
  Array.from({ length: 500 }, (_, i) => {
    const ts = now - (500 - i) * 34 * 6e4;
    const text = BOOK_LINES[(i * 7 + 3) % BOOK_LINES.length];
    if (i % 5 === 2) return { id: 'bk' + i, type: 'text', mode: 'named', text, ts, name: BOOK_NAMES[i % 3] };
    const [aid, alias, seed] = BOOK_ANON[i % 4];
    return { id: 'bk' + i, type: 'text', mode: 'anon', text, ts, aid, alias, seed };
  });

// Message storage (Roadmap 11): new messages live in page docs, chats/{id}/pages/{n}, up to PAGE_MAX each, so a
// 500-message chat is about 5 docs instead of 500 (no 25,000-doc cap). store.msgs holds older one-doc-per-message
// chats ("legacy"), which still load. Same as web.
export const PAGE_MAX = 100;
export type MsgPage = { n: number; msgs: Msg[] };
export const toPages = (ms: Msg[]): MsgPage[] =>
  Array.from({ length: Math.ceil(ms.length / PAGE_MAX) }, (_, n) => ({ n, msgs: ms.slice(n * PAGE_MAX, (n + 1) * PAGE_MAX) }));

// Friends (Roadmap 10), same model as web's users docs: each person lists who THEY added; a friendship is mutual
// (both lists hold each other). One-sided = "Requested" for the adder, "Added you" for the other. 'me' is this device.
// Sample people only, no phone numbers; searching by number matches nobody here.
// noAnon = "Leave me out of anonymous chats" (Roadmap 11): they can't be added to or join chats with anonymous messages On.
// why = sample reason someone shows up in your Community when they aren't a friend of a friend (near you, close in age).
export type Person = { id: string; name: string; friends: string[]; noAnon?: boolean; why?: string };
export const ME = 'me';
export const samplePeople = (): Record<string, Person> => {
  const g: [string, string, string[]][] = [
    ['me', 'You', ['maya', 'sam']],
    ['maya', 'Maya', ['me', 'priya', 'leo']],
    ['sam', 'Sam', ['me', 'leo', 'nina']],
    ['jake', 'Jake', ['me', 'nina']],
    ['priya', 'Priya', ['maya']],
    ['leo', 'Leo', ['maya', 'sam']],
    ['nina', 'Nina', ['sam', 'jake']],
    ['omar', 'Omar', []],
    ['tess', 'Tess', ['omar']],
    ['rin', 'Rin', []],
  ];
  const why: Record<string, string> = { omar: 'Near you · 2 mi away', tess: 'Close in age', rin: 'Near you · same neighborhood' };
  return Object.fromEntries(g.map(([id, name, friends]) => [id, { id, name, friends, ...(id === 'leo' ? { noAnon: true } : {}), ...(why[id] ? { why: why[id] } : {}) }]));
};

export const store: { chats: Record<string, Chat>; mine: Record<string, Me>; msgs: Record<string, Msg[]>; pages: Record<string, MsgPage[]>; posts: Post[]; replies: Record<string, Reply[]>; events: Ev[]; trips: Trip[]; cals: Cal[]; people: Record<string, Person>; hidden: string[] } = {
  people: samplePeople(),
  hidden: [],
  events: [
    { id: 'e1', title: 'Taco Tuesday', start: at(2, 19), place: 'Los Tacos', circle: 'friends', cover: 'food', ts: now - 864e5, mode: 'named', name: 'Maya', going: 4, maybe: 2, cant: 1, names: { going: ['Maya', 'Jake'], maybe: [], cant: [] } },
    { id: 'e2', title: 'Ski day', start: at(9, 7), place: 'Big Sky', circle: 'community', cover: 'outdoors', ts: now - 2 * 864e5, mode: 'anon', alias: 'Lunar Gecko', seed: 6731, going: 6, maybe: 3, cant: 0, names: { going: [], maybe: [], cant: [] } },
  ],
  cals: [
    { id: 'c1', name: 'Maya', circle: 'friends', busy: [dkey(at(2, 12)), dkey(at(3, 12)), dkey(at(10, 12))], ts: now - 864e5 },
    { id: 'c2', name: 'Sam', circle: 'community', busy: [dkey(at(3, 12)), dkey(at(5, 12)), dkey(at(9, 12))], ts: now - 2 * 864e5 },
  ],
  trips: [
    { id: 't1', name: 'Jake', uid: 'jake', from: dkey(at(-1, 12)), to: dkey(at(7, 12)), place: 'Denver', circle: 'friends', ts: now - 864e5 },
    { id: 't2', name: 'Sam', uid: 'sam', from: dkey(at(5, 12)), to: dkey(at(8, 12)), place: 'Austin', circle: 'friends', ts: now - 2 * 36e5 },
  ],
  replies: {
    // p1 is your post (posted as Anon): you can Remove replies on it and see how often each was reported.
    p1: [
      { id: 'r3', mode: 'named', text: 'it was me. you are welcome', ts: now - 12 * 6e4, name: 'Jake' },
      { id: 'r4', mode: 'anon', text: 'pizza thief strikes again', ts: now - 8 * 6e4, alias: 'Grumpy Heron', seed: 4410, reports: 2 },
    ],
    p3: [
      { id: 'r1', mode: 'named', text: 'yes. I can find a place near Big Sky', ts: now - 4 * 36e5, name: 'Maya' },
      { id: 'r2', mode: 'anon', text: 'only if there is a hot tub', ts: now - 3 * 36e5, alias: 'Toasty Owl', seed: 1188 },
    ],
  },
  posts: [
    { id: 'p0', kind: 'idea', mode: 'anon', circle: 'friends', text: '', idea: { title: 'Pottery class', when: 'a weeknight in January', place: '' }, yes: 3, no: 1, ts: now - 40 * 6e4, likes: 1, alias: 'Velvet Panda', seed: 3307 },
    { id: 'p1', mode: 'anon', circle: 'friends', text: 'whoever left the last slice of pizza in the fridge: thank you, you are a hero', ts: now - 18 * 6e4, likes: 4, alias: 'Sunny Quokka', seed: 2210, mine: true, replies: 2 },
    { id: 'p2', mode: 'named', circle: 'community', text: 'Anyone at the office want to do a lunch run to the taco place Friday?', ts: now - 2 * 36e5, likes: 2, name: 'Maya', event: 'e1' },
    { id: 'p3', mode: 'anon', circle: 'friends', text: 'hot take: we should do a cabin trip in February instead of another bar night', ts: now - 5 * 36e5, likes: 7, alias: 'Lunar Gecko', seed: 6731, replies: 2 },
  ],
  chats: {
    ski: { id: 'ski', name: 'Ski trip crew', members: 7, createdAt: now - 864e5, owner: true, count: 4, here: 2, lastText: 'who is actually driving saturday', lastWho: 'Cosmic Walrus', lastTs: now - 4 * 6e4 },
    book: { id: 'book', name: 'Book club', members: 8, createdAt: now - 12 * 864e5, count: 500, lastText: 'love the cover though', lastWho: 'Fuzzy Ibis', lastTs: now - 34 * 6e4 },
    // Roommates has Allow anonymous messages Off: one Send button, everyone sends as themselves, poll votes stay anonymous.
    rm: { id: 'rm', name: 'Roommates', anon: false, members: 3, createdAt: now - 3 * 864e5, count: 1, lastText: 'dishes. again.', lastWho: 'Jake', lastTs: now - 2 * 36e5 },
    // Not joined yet: try the join card with code "fridaynight".
    // Maya added you: shows in Messages as New until you join (web: users/{you}/chats/{id}).
    cabin: { id: 'cabin', name: 'Cabin weekend', members: 3, createdAt: now - 20 * 6e4, count: 0, people: ['maya', 'me', 'priya', 'nina'], anon: true, addedBy: 'maya' },
    fridaynight: { id: 'fridaynight', name: 'Friday night', members: 6, createdAt: now - 2 * 864e5, count: 2, here: 1, lastText: '📊 Friday plan?', lastWho: 'Neon Badger', lastTs: now - 50 * 6e4 },
  },
  mine: {
    ski: { mid: 'me1', alias: 'Velvet Otter', seed: 4242 },
    rm: { mid: 'me2', alias: 'Lucky Heron', seed: 913 },
    book: { mid: 'me3', alias: 'Sneaky Crane', seed: 7781 },
  },
  msgs: {
    ski: [
      { id: 'a', type: 'text', mode: 'anon', text: 'honestly alta > snowbird and I will not be taking questions', ts: now - 30 * 6e4, aid: 'x1', alias: 'Spicy Moose', seed: 77, reports: 2 },
      { id: 'b', type: 'text', mode: 'named', text: 'I can drive if someone covers gas', ts: now - 12 * 6e4, name: 'Bradley', mine: true },
      // Event card: keeps only the event id (+ title for previews); counts come from the live event, same as Calendar.
      { id: 'g', type: 'event', mode: 'anon', ev: 'e2', title: 'Ski day', text: '📅 Ski day', ts: now - 8 * 6e4, aid: 'x1', alias: 'Spicy Moose', seed: 77 },
      { id: 'c', type: 'text', mode: 'anon', text: 'who is actually driving saturday', ts: now - 4 * 6e4, aid: 'x2', alias: 'Cosmic Walrus', seed: 5120 },
      { id: 'h', type: 'text', mode: 'named', text: 'also tacos before? ' + `${WEB}#event-e1`, ts: now - 2 * 6e4, name: 'Maya' },
    ],
    fridaynight: [
      { id: 'e', type: 'text', mode: 'anon', text: 'karaoke or bowling', ts: now - 55 * 6e4, aid: 'x3', alias: 'Neon Badger', seed: 3301 },
      { id: 'f', type: 'poll', mode: 'anon', q: 'Friday plan?', opts: ['Karaoke', 'Bowling', 'Both, obviously'], v: [2, 1, 0], text: 'Friday plan?', ts: now - 50 * 6e4, aid: 'x3', alias: 'Neon Badger', seed: 3301 },
    ],
    rm: [{ id: 'd', type: 'text', mode: 'named', text: 'dishes. again.', ts: now - 2 * 36e5, name: 'Jake' }],
  },
  // Book club is stored the new way: 500 messages in 5 page docs.
  pages: { book: toPages(bookMsgs()) },
};

// Every message of a chat, oldest first: legacy per-message docs + page docs, merged by time.
const cache: Record<string, { l?: Msg[]; p?: MsgPage[]; all: Msg[] }> = {};
export function chatMsgs(chat: string): Msg[] {
  const l = store.msgs[chat], p = store.pages[chat], c = cache[chat];
  if (c && c.l === l && c.p === p) return c.all;
  const all = [...(l || []), ...(p || []).flatMap((x) => x.msgs)].sort((a, b) => a.ts - b.ts);
  cache[chat] = { l, p, all };
  return all;
}
// Docs a chat uses: one per legacy message + one per page.
export const docCount = (chat: string) => (store.msgs[chat]?.length || 0) + (store.pages[chat]?.length || 0);
// New message: appended to the last page, or a new page once it holds PAGE_MAX.
export function addMsg(chat: string, m: Msg) {
  const ps = store.pages[chat] || [];
  const last = ps[ps.length - 1];
  store.pages[chat] = last && last.msgs.length < PAGE_MAX ? [...ps.slice(0, -1), { ...last, msgs: [...last.msgs, m] }] : [...ps, { n: last ? last.n + 1 : 0, msgs: [m] }];
}
// Reactions, votes, reports, delete: rewrite the one message inside its page (or its legacy doc). False if not found.
export function updMsg(chat: string, mid: string, fn: (m: Msg) => Msg | null) {
  const l = store.msgs[chat];
  const li = l ? l.findIndex((m) => m.id === mid) : -1;
  if (l && li >= 0) {
    const nm = fn(l[li]);
    if (!nm) return false;
    store.msgs[chat] = l.map((m, i) => (i === li ? nm : m));
    return true;
  }
  const ps = store.pages[chat] || [];
  for (let k = 0; k < ps.length; k++) {
    const i = ps[k].msgs.findIndex((m) => m.id === mid);
    if (i < 0) continue;
    const nm = fn(ps[k].msgs[i]);
    if (!nm) return false;
    store.pages[chat] = ps.map((p, j) => (j === k ? { ...p, msgs: p.msgs.map((m, x) => (x === i ? nm : m)) } : p));
    return true;
  }
  return false;
}

// Day dividers in chats: Today / Yesterday / weekday this week / "Mon, Dec 7" (year added if not this year). Same as web dayLabel().
export const dayLabel = (t: number) => {
  const d = new Date(t), n = new Date(), y = new Date(n);
  y.setDate(n.getDate() - 1);
  if (d.toDateString() === n.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  if (n.getTime() - t < 6 * 864e5) return d.toLocaleDateString([], { weekday: 'long' });
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', ...(d.getFullYear() !== n.getFullYear() ? { year: 'numeric' as const } : {}) });
};

export const ago = (t?: number) => {
  if (!t) return '';
  const s = (Date.now() - t) / 1e3;
  return s < 60 ? 'now' : s < 3600 ? Math.floor(s / 60) + 'm' : s < 86400 ? Math.floor(s / 3600) + 'h' : new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });
};
