import { useEffect, useReducer } from 'react';
import { store, codeIn, rid, roll, chatMsgs, addMsg, updMsg, type Chat, type Circle, type Cover, type Ev, type Msg, type Post, type Reply, type Rsvp, type Trip, type Cal, ME } from './data';
import { preview } from './messages';
import { onMode } from './theme';

// Minimal pub/sub so every screen re-renders when the in-memory store changes.
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function useStore() {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    subs.add(bump);
    const off = onMode(bump); // Light / Dark switch: re-render so C.x and themed() styles follow
    return () => (subs.delete(bump), off());
  }, []);
  return store;
}

export type User = { phone: string; name: string; since: number };
export type Tab = 'cal' | 'home' | 'msgs';
// Tab bar keys: Chats · Friends · Community · Calendar (Bradley 2026-12-18). Friends and Community are the Home feed for one circle.
export type TabKey = 'msgs' | 'friends' | 'comm' | 'cal';
// UI-only login (no SMS yet). Kept in memory; the name feeds "Send as me".
export const state: { test: boolean; myName: string; user: User | null; tab: Tab; circle: Circle; aud: Circle; openEv: string | null; openDay: string | null } = { test: false, myName: 'Bradley', user: null, tab: 'home', circle: 'friends', aud: 'friends', openEv: null, openDay: null };

// Four tabs: Chats · Friends (landing) · Community · Calendar. Same as web's setTab(): the feed tab you're in is who sees what you write.
export function setTab(t: Tab | TabKey) {
  if (t === 'friends' || t === 'comm') {
    state.circle = state.aud = t === 'comm' ? 'community' : 'friends';
    t = 'home';
  }
  state.tab = t;
  emit();
}
// Open an event on the Calendar page (from a post's event chip). Calendar picks up state.openEv and clears it.
export function openEvent(id: string) {
  state.tab = 'cal';
  state.openEv = id;
  emit();
}
// Open the Calendar on a day (from a Plans card on Home, like web's openDay()). Calendar picks up state.openDay and clears it.
export function openDay(k: string) {
  state.tab = 'cal';
  state.openDay = k;
  emit();
}
// Floating + menu (web's #fab): switch to the page that owns the create flow and ask it to open.
// Home focuses the composer, Messages opens the new-chat row, Calendar opens New event. Each page clears want.make.
export type Make = 'post' | 'chat' | 'event';
export const want: { make: Make | null; hideFab: boolean } = { make: null, hideFab: false };
export function startMake(k: Make) {
  state.tab = k === 'post' ? 'home' : k === 'chat' ? 'msgs' : 'cal';
  want.make = k;
  emit();
}
export function setHideFab(v: boolean) {
  if (want.hideFab === v) return;
  want.hideFab = v;
  emit();
}
export function setCircle(c: Circle) {
  state.circle = state.aud = c;
  emit();
}
export function setAud(c: Circle) {
  state.aud = c;
  emit();
}

// Calendar (same as web's newEvent/setRsvp/tripSheet). Events share the post rate limit (3 per minute).
export function addEvent(mode: 'anon' | 'named', title: string, start: number, place: string, circle: Circle, cover: Cover = 'party') {
  if (postWait()) return null;
  const r = roll();
  const ts = Date.now();
  postLog.push(ts);
  const base = { id: rid(10), title, start, place, circle, cover, ts, mode, going: 0, maybe: 0, cant: 0, names: { going: [], maybe: [], cant: [] }, mine: true };
  // hosted as Anon: alias + face only; as me: name only. Never both.
  const e: Ev = mode === 'anon' ? { ...base, alias: r.alias, seed: r.seed } : { ...base, name: state.myName };
  store.events = [...store.events, e].sort((a, b) => a.start - b.start);
  lastEv = e.id;
  emit();
  return mode === 'anon' ? r.alias : '';
}
// id of the event this device made last, so the post composer can attach it right away.
export let lastEv = '';
export const myRsvp: Record<string, { k: Rsvp; named: boolean; name?: string }> = {};
export function setRsvp(id: string, next: { k: Rsvp; named: boolean } | null) {
  const prev = myRsvp[id];
  const nx: { k: Rsvp; named: boolean; name?: string } | null = next && (next.named ? { ...next, name: state.myName } : next);
  store.events = store.events.map((e) => {
    if (e.id !== id) return e;
    const o: Ev = { ...e, names: { going: [...e.names.going], maybe: [...e.names.maybe], cant: [...e.names.cant] } };
    if (prev) {
      o[prev.k] = Math.max(0, o[prev.k] - 1);
      const i = prev.named && prev.name ? o.names[prev.k].indexOf(prev.name) : -1;
      if (i >= 0) o.names[prev.k].splice(i, 1);
    }
    if (nx) {
      o[nx.k] += 1;
      if (nx.named && nx.name) o.names[nx.k].push(nx.name);
    }
    return o;
  });
  if (nx) myRsvp[id] = nx;
  else delete myRsvp[id];
  emit();
}
// The host edits the plan details; how they hosted (Anon alias or name) and the RSVPs stay. Same as web's newEvent(…, ed).
export function editEvent(id: string, ch: { title: string; start: number; place: string; circle: Circle; cover: Cover }) {
  store.events = store.events.map((e) => (e.id === id ? { ...e, ...ch, edited: Date.now() } : e)).sort((a, b) => a.start - b.start);
  emit();
}
export function delEvent(id: string) {
  store.events = store.events.filter((e) => e.id !== id);
  emit();
}
export function addTrip(from: string, to: string, place: string, circle: Circle = 'friends') {
  const t: Trip = { id: rid(10), name: state.myName, from, to, place, circle, ts: Date.now(), mine: true };
  store.trips = [...store.trips, t].sort((a, b) => (a.from < b.from ? -1 : 1));
  emit();
}
// Share my calendar (same as web's shareSheet): one named doc per person, busy days only.
export function saveCal(circle: Circle, busy: string[]) {
  const me = store.cals.find((c) => c.mine);
  const c: Cal = { id: me?.id || rid(10), name: state.myName, circle, busy: [...busy].sort(), ts: Date.now(), mine: true };
  store.cals = [c, ...store.cals.filter((x) => !x.mine)];
  emit();
}
export function stopCal() {
  store.cals = store.cals.filter((c) => !c.mine);
  emit();
}
export function delTrip(id: string) {
  store.trips = store.trips.filter((t) => t.id !== id);
  emit();
}

// Home posts. Max 3 per minute on this device. Returns the alias used for anon posts, '' for named, or null if rate-limited.
const postLog: number[] = [];
export function postWait() {
  const now = Date.now();
  while (postLog.length && now - postLog[0] >= 60000) postLog.shift();
  return postLog.length >= 3 ? Math.ceil((postLog[0] + 60000 - now) / 1000) : 0;
}
export function addPost(mode: 'anon' | 'named', text: string, event?: string) {
  if (postWait()) return null;
  const r = roll();
  const ts = Date.now();
  postLog.push(ts);
  // anon: one-off alias + face only; named: name only. Never both.
  const p: Post = mode === 'anon'
    ? { id: rid(10), text, ts, mode, circle: state.aud, likes: 0, alias: r.alias, seed: r.seed, mine: true }
    : { id: rid(10), text, ts, mode, circle: state.aud, likes: 0, name: state.myName, mine: true };
  if (event) p.event = event;
  store.posts = [p, ...store.posts];
  emit();
  return mode === 'anon' ? r.alias : '';
}
// "Would you go?" (web's ideaSheet/ideaVote/ideaToEvent). Asked as Anon: alias + face only; as me: name only.
export function addIdea(mode: 'anon' | 'named', title: string, when: string, place: string) {
  if (postWait()) return null;
  const r = roll();
  const ts = Date.now();
  postLog.push(ts);
  const base = { id: rid(10), kind: 'idea' as const, text: '', idea: { title, when, place }, yes: 0, no: 0, ts, mode, circle: state.aud, likes: 0, mine: true };
  const p: Post = mode === 'anon' ? { ...base, alias: r.alias, seed: r.seed } : { ...base, name: state.myName };
  store.posts = [p, ...store.posts];
  emit();
  return mode === 'anon' ? r.alias : '';
}
// Which way this device answered; the post only keeps counts, never who.
export const myIv: Record<string, 'yes' | 'no'> = {};
export function ideaVote(id: string, k: 'yes' | 'no') {
  const prev = myIv[id];
  const next = prev === k ? null : k;
  store.posts = store.posts.map((p) => {
    if (p.id !== id || p.made) return p;
    const o = { yes: p.yes || 0, no: p.no || 0 };
    if (prev) o[prev] = Math.max(0, o[prev] - 1);
    if (next) o[next]++;
    return { ...p, ...o };
  });
  if (next) myIv[id] = next;
  else delete myIv[id];
  emit();
  return next;
}
export function ideaMade(id: string, ev: string) {
  store.posts = store.posts.map((p) => (p.id === id ? { ...p, made: ev } : p));
  emit();
}
export const liked: Record<string, boolean> = {};
export function likePost(id: string) {
  const on = !liked[id];
  if (on) liked[id] = true;
  else delete liked[id];
  store.posts = store.posts.map((p) => (p.id === id ? { ...p, likes: Math.max(0, p.likes + (on ? 1 : -1)) } : p));
  emit();
}
export function delPost(id: string) {
  store.posts = store.posts.filter((p) => p.id !== id);
  delete store.replies[id];
  emit();
}

// Replies (same as web's sendReply()). One anon alias per post on this device, so your replies in a
// thread read as one voice but never link to your other aliases or your name.
export const replyAlias: Record<string, { alias: string; seed: number }> = {};
// Replies share the post log, max 5 a minute (web's sendReply()). Returns seconds to wait, or 0.
export function replyWait() {
  const now = Date.now();
  while (postLog.length && now - postLog[0] >= 60000) postLog.shift();
  return postLog.length >= 5 ? Math.ceil((postLog[0] + 60000 - now) / 1000) : 0;
}
export function addReply(pid: string, mode: 'anon' | 'named', text: string) {
  if (replyWait()) return null;
  const ts = Date.now();
  postLog.push(ts);
  let r: Reply;
  if (mode === 'anon') {
    const a = (replyAlias[pid] ||= roll());
    r = { id: rid(10), text, ts, mode, alias: a.alias, seed: a.seed, mine: true };
  } else r = { id: rid(10), text, ts, mode, name: state.myName, mine: true };
  store.replies = { ...store.replies, [pid]: [...(store.replies[pid] || []), r] };
  store.posts = store.posts.map((p) => (p.id === pid ? { ...p, replies: (p.replies || 0) + 1 } : p));
  emit();
  return mode === 'anon' ? r.alias! : '';
}
export function delReply(pid: string, id: string) {
  store.replies = { ...store.replies, [pid]: (store.replies[pid] || []).filter((r) => r.id !== id) };
  store.posts = store.posts.map((p) => (p.id === pid ? { ...p, replies: Math.max(0, (p.replies || 0) - 1) } : p));
  emit();
}
// Report a reply: bumps a count on the reply (the post's owner sees it); who reported is never stored on it.
export const reportedReplies: Record<string, boolean> = {};
export function reportReply(pid: string, id: string) {
  if (reportedReplies[id]) return;
  reportedReplies[id] = true;
  store.replies = { ...store.replies, [pid]: (store.replies[pid] || []).map((r) => (r.id === id ? { ...r, reports: (r.reports || 0) + 1 } : r)) };
  emit();
}
// Report a post: bumps a count on the post; who reported is never stored on it.
export const reportedPosts: Record<string, boolean> = {};
export function reportPost(id: string) {
  if (reportedPosts[id]) return;
  reportedPosts[id] = true;
  store.posts = store.posts.map((p) => (p.id === id ? { ...p, reports: (p.reports || 0) + 1 } : p));
  emit();
}

export function login(phone: string, name: string) {
  state.user = { phone: '+1' + phone, name, since: Date.now() };
  state.myName = name;
  state.tab = 'home';
  emit();
}

export function setName(name: string) {
  if (state.user) state.user.name = name;
  state.myName = name;
  emit();
}

export function logout() {
  state.user = null;
  state.tab = 'home';
  emit();
}

export function setTest(v: boolean) {
  state.test = v;
  emit();
}

export function createChat(name: string, people: string[] = [], anon?: boolean) {
  const id = rid(8);
  const r = roll();
  if (anon !== false) people = people.filter((p) => !noAnon(p));
  const c: Chat = { id, name, members: 1, createdAt: Date.now(), owner: true, people: [ME, ...people], ...(anon === undefined ? {} : { anon }) };
  store.chats[id] = c;
  store.mine[id] = { mid: rid(12), ...r };
  store.pages[id] = [];
  emit();
  return id;
}

// Add people to a chat you're in (Chat info → Add people), matching web's addPeople(): they join the chat's
// people list and see it in their Messages. Front end only: sample friends don't get a real notice.
export function addPeople(id: string, ids: string[]) {
  const c = store.chats[id];
  if (c && c.anon !== false) ids = ids.filter((p) => !noAnon(p));
  if (!c || !ids.length) return;
  c.people = [...new Set([...(c.people?.length ? c.people : [ME]), ...ids])];
  emit();
}

// Join by link (deep links): unknown chats open an empty chat (front end only, no lookup yet).
export function openCode(raw: string) {
  const id = codeIn(raw).replace(/[^a-z0-9]/g, '');
  if (!id) return null;
  if (!store.chats[id]) {
    store.chats[id] = { id, name: 'Chat ' + id, members: 0, createdAt: Date.now() };
    store.pages[id] = [];
  }
  return id;
}

// Members straight in (R13): everyone picked for a chat (its people list) counts as a member right away, joined or not.
// Older chats without a people list count joined aliases. Same as web's memN().
export const memN = (c?: Chat) => Math.max(c?.members || 0, new Set(c?.people || []).size);
export const inPeople = (id: string) => !!store.chats[id]?.people?.includes(ME);

// Takes the alias shown on the join card; rerolls if someone in the chat already uses it.
export function joinChat(id: string, r: { alias: string; seed: number }) {
  if (store.chats[id]?.anon !== false && noAnon(ME)) return false;
  const taken = new Set(chatMsgs(id).map((m) => m.alias).filter(Boolean));
  while (taken.has(r.alias)) r = roll();
  store.mine[id] = { mid: rid(12), ...r };
  store.chats[id].members += 1;
  delete store.chats[id].addedBy;
  emit();
  return true;
}

// Chat info actions (front end only). Rename is for the creator; leaving drops this device's alias and the chat leaves the feed.
export function renameChat(id: string, name: string) {
  const c = store.chats[id];
  const v = name.trim().slice(0, 40);
  if (!c || !v) return false;
  c.name = v;
  emit();
  return true;
}
export function leaveChat(id: string) {
  const c = store.chats[id];
  if (!c || !store.mine[id]) return;
  delete store.mine[id];
  delete reads[id];
  c.members = Math.max(0, c.members - 1);
  if (c.people) c.people = c.people.filter((u) => u !== ME);
  c.owner = false;
  delete c.addedBy;
  emit();
}

// Reports: this device remembers what it reported (one report per message per device); the message only gets
// a count (reports), never who reported. Same as web.
export const reports: { chat: string; ts: number; at: number }[] = [];
export function report(chat: string, ts: number, mid?: string) {
  if (reports.some((x) => x.chat === chat && x.ts === ts)) return;
  reports.push({ chat, ts, at: Date.now() });
  if (mid) updMsg(chat, mid, (m) => ({ ...m, reports: (m.reports || 0) + 1 }));
  emit();
}
// Reports list (creator only, in Chat info): reported messages still showing, newest first.
export function reportedMsgs(chat: string) {
  return chatMsgs(chat).filter((m) => (m.reports || 0) > 0 && !m.deleted).reverse();
}
export function dismissReport(chat: string, mid: string) {
  updMsg(chat, mid, (m) => ({ ...m, reports: 0, reviewed: true }));
  emit();
}

// Send rate limit: at most RATE_MAX messages per RATE_WIN ms on this device (same as web).
// Returns 0 and counts the send, or the seconds to wait.
export const RATE_MAX = 5, RATE_WIN = 10000;
let sendLog: number[] = [];
export function rateWait() {
  const now = Date.now();
  sendLog = sendLog.filter((t) => now - t < RATE_WIN);
  if (sendLog.length >= RATE_MAX) return Math.ceil((sendLog[0] + RATE_WIN - now) / 1000);
  sendLog.push(now);
  return 0;
}

// Creator tools (front end only): owner removes a message for everyone, or mutes an alias by its per-chat id.
export function delMsg(chat: string, mid: string) {
  updMsg(chat, mid, (m) => ({ ...m, deleted: true, text: '', reports: 0 }));
  emit();
}
export function muteAlias(chat: string, aid: string, on: boolean) {
  const c = store.chats[chat];
  const cur = c.muted || [];
  c.muted = on ? [...new Set([...cur, aid])] : cur.filter((x) => x !== aid);
  emit();
}

// Reactions: counts only (rx on the message), never who; this device's pick is kept locally in myRx.
export const RX = ['❤️', '😂', '😮', '😢', '🔥', '👍'];
export const myRx: Record<string, string> = {};
export function react(chat: string, mid: string, e: string) {
  const k = chat + '/' + mid, prev = myRx[k];
  updMsg(chat, mid, (m) => {
    const rx = { ...(m.rx || {}) };
    if (prev) rx[prev] = Math.max(0, (rx[prev] || 0) - 1);
    if (prev !== e) rx[e] = (rx[e] || 0) + 1;
    return { ...m, rx };
  });
  if (prev !== e) myRx[k] = e;
  else delete myRx[k];
  emit();
}

// Polls: counts only (v on the message), never who. Each alias (this device's membership in the chat) gets one vote,
// kept locally in myVote so it can be changed or taken back. Same as web's anon.pv.
export const myVote: Record<string, number> = {};
export function vote(chat: string, mid: string, i: number) {
  const k = chat + '/' + mid, prev = myVote[k];
  const ok = updMsg(chat, mid, (m) => {
    if (m.closed || !store.mine[chat]) return null;
    const v = (m.opts || []).slice(0, 4).map((_, j) => Math.max(0, m.v?.[j] || 0));
    if (prev !== undefined && v[prev] > 0) v[prev]--;
    if (prev !== i) v[i]++;
    return { ...m, v };
  });
  if (!ok) return false;
  if (prev !== i) myVote[k] = i;
  else delete myVote[k];
  emit();
  return true;
}
export function closePoll(chat: string, mid: string) {
  updMsg(chat, mid, (m) => ({ ...m, closed: true }));
  emit();
}

type Body = Pick<Msg, 'type' | 'text' | 'q' | 'opts' | 'ev' | 'title'>;
// One write path for every message type (same as web's post()).
function post(id: string, mode: 'anon' | 'named', body: Body) {
  const me = store.mine[id];
  // Anonymous messages Off (R11): an Off chat never stores an anon message, whatever the caller asked for.
  if (store.chats[id]?.anon === false) mode = 'named';
  const ts = Date.now();
  // anon carries only the per-chat alias; named carries only the name. Never both.
  const m: Msg =
    mode === 'anon'
      ? { id: rid(10), ...body, mode, ts, aid: me.mid, alias: me.alias, seed: me.seed }
      : { id: rid(10), ...body, mode, ts, name: state.myName, mine: true };
  addMsg(id, m);
  const c = store.chats[id];
  Object.assign(c, { lastText: preview(m).slice(0, 80), lastWho: mode === 'anon' ? me.alias : state.myName, lastTs: ts, count: (c.count || 0) + 1 });
  if (openChat === id) reads[id] = c.count || 0;
  typing[id] = false;
  emit();
}
export function send(id: string, mode: 'anon' | 'named', text: string) {
  post(id, mode, { type: 'text', text });
}
// Poll: question + 2-4 distinct options. Returns an error message, or '' when posted.
export function sendPoll(id: string, mode: 'anon' | 'named', q: string, raw: string[]) {
  const opts = raw.map((o) => o.trim()).filter(Boolean);
  q = q.trim();
  if (!q) return 'Add a question';
  if (opts.length < 2) return 'Add at least 2 options';
  if (new Set(opts.map((o) => o.toLowerCase())).size !== opts.length) return 'Options need to be different';
  post(id, mode, { type: 'poll', q, opts: opts.slice(0, 4), text: q });
  return '';
}

// Event card: drop an upcoming event into the chat (same as web's chatEvSheet()). Returns an error message, or '' when sent.
export function sendEvent(id: string, mode: 'anon' | 'named', evId: string) {
  const e = store.events.find((x) => x.id === evId);
  if (!e) return 'That event was deleted';
  post(id, mode, { type: 'event', ev: e.id, title: e.title, text: '📅 ' + e.title });
  return '';
}

// ---- Live feed (front end only) ----
// Unread: this device keeps the message count it last saw per chat; the pill shows the difference.
// Sample start: one unread in Ski trip crew, Roommates read.
export const reads: Record<string, number> = { ski: 3, rm: 1 };
let openChat: string | null = null;
export function unread(id: string) {
  const c = store.chats[id];
  if (!c || id === openChat) return 0;
  return Math.max(0, (c.count || 0) - (reads[id] ?? (c.count || 0)));
}
export function markRead(id: string | null) {
  openChat = id;
  if (id && store.chats[id]) reads[id] = store.chats[id].count || 0;
  emit();
}

// "Someone is typing…": who is never known, only that someone in this chat is.
// Simulated here: people present in a chat (chat.here > 0) type now and then, and
// sometimes post, which bumps the feed order and unread pills.
export const typing: Record<string, boolean> = {};
const SIM = ['ok but hear me out', 'lol no', 'who is bringing snacks', 'this is the best chat', 'not me reading this at work', 'vote: tacos?', 'wait what happened', '👀'];
let simOn = false;
export function startLive() {
  if (simOn) return;
  simOn = true;
  let tick = 0;
  setInterval(() => {
    tick++;
    for (const id of Object.keys(store.mine)) {
      const c = store.chats[id];
      if (!c?.here) continue;
      const k = (tick + id.length) % 6;
      if (k === 0) typing[id] = true;
      else if (k === 1 && typing[id]) {
        typing[id] = false;
        if (tick % 4 === 1) simPost(id);
      } else typing[id] = false;
    }
    emit();
  }, 2500);
}
function simPost(id: string) {
  const c = store.chats[id];
  const prev = chatMsgs(id).filter((m) => m.mode === 'anon' && m.aid !== store.mine[id]?.mid);
  const who = prev.length ? prev[Math.floor(Math.random() * prev.length)] : { aid: rid(12), ...roll() };
  const ts = Date.now();
  const text = SIM[Math.floor(Math.random() * SIM.length)];
  // Anon: alias only, never a name.
  const m: Msg = { id: rid(10), type: 'text', mode: 'anon', text, ts, aid: who.aid, alias: who.alias, seed: who.seed };
  addMsg(id, m);
  Object.assign(c, { lastText: text, lastWho: who.alias, lastTs: ts, count: (c.count || 0) + 1 });
  if (openChat === id) reads[id] = c.count || 0;
}

// ---- Friends (Roadmap 10): same rules as web's friend helpers (addedBy / isFriend / mutualN / reqsIn / suggest).
const P = () => store.people;
export const addedBy = (a: string, b: string) => !!P()[a]?.friends.includes(b);
export const isFriend = (id: string) => addedBy(ME, id) && addedBy(id, ME);
export const friendsOf = (id: string) => (P()[id]?.friends || []).filter((f) => addedBy(f, id) && P()[f]);
export const myFriends = () => friendsOf(ME).sort((a, b) => P()[a].name.localeCompare(P()[b].name));
export const mutualN = (id: string) => { const mf = new Set(friendsOf(ME)); return friendsOf(id).filter((f) => mf.has(f)).length; };
// Mutual friends A-Z, and "Friends with Maya" / "Friends with Maya + 2 more" (same as web's mutTxt()).
export const mutuals = (id: string) => { const mf = new Set(friendsOf(ME)); return friendsOf(id).filter((f) => mf.has(f)).sort((a, b) => P()[a].name.localeCompare(P()[b].name)); };
export const mutTxt = (id: string) => { const m = mutuals(id); return m.length ? 'Friends with ' + P()[m[0]].name + (m.length > 1 ? ` + ${m.length - 1} more` : '') : ''; };
// Requests you sent that they haven't answered yet.
export const sentReqs = () => P()[ME].friends.filter((id) => id !== ME && P()[id] && !addedBy(id, ME)).sort((a, b) => P()[a].name.localeCompare(P()[b].name));
export const reqsIn = () => Object.keys(P()).filter((id) => id !== ME && addedBy(id, ME) && !addedBy(ME, id) && !store.hidden.includes(id));
export function suggest() {
  const seen = new Set([ME, ...P()[ME].friends, ...store.hidden, ...reqsIn()]);
  const n: Record<string, number> = {};
  for (const f of friendsOf(ME)) for (const g of friendsOf(f)) if (!seen.has(g)) n[g] = (n[g] || 0) + 1;
  return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x[0]);
}
// Community tab: people who aren't your friends yet, each with why (same as web's commPeople()/commWhy()):
// friends of friends first, then people near you / close in age (sample), then anyone else on Anon.
export function commPeople() {
  const skip = new Set([ME, ...myFriends(), ...store.hidden]);
  const rank = (id: string) => mutualN(id) * 10 + (P()[id].why ? 1 : 0);
  return Object.keys(P()).filter((id) => !skip.has(id)).sort((a, b) => rank(b) - rank(a) || P()[a].name.localeCompare(P()[b].name)).slice(0, 12);
}
export function commWhy(id: string) {
  const m = mutTxt(id);
  if (addedBy(id, ME) && !addedBy(ME, id)) return 'Added you' + (m ? ' · ' + m.replace('Friends with', 'with') : '');
  if (addedBy(ME, id)) return 'Request sent';
  return m || P()[id].why || 'On Anon';
}
// New chat picker: friends of friends with who connects you (same as web fofs()).
export function fofs() {
  const mf = friendsOf(ME), fs = new Set(mf), via: Record<string, string[]> = {};
  for (const f of mf) for (const g of friendsOf(f)) if (g !== ME && !fs.has(g)) (via[g] = via[g] || []).push(f);
  return Object.entries(via).sort((a, b) => b[1].length - a[1].length || P()[a[0]].name.localeCompare(P()[b[0]].name)).map(([id, v]) => ({ id, via: v }));
}
// Chats in Messages: ones you joined + ones a friend added you to.
export const feedIds = () => Object.keys(store.chats).filter((id) => store.mine[id] || store.chats[id].addedBy);
export function searchPeople(t: string) {
  const l = t.trim().toLowerCase();
  if (!l || /^[\d\s()+.-]+$/.test(l)) return [];
  return Object.keys(P()).filter((id) => id !== ME && P()[id].name.toLowerCase().includes(l)).sort((a, b) => mutualN(b) - mutualN(a)).slice(0, 20);
}
// "Leave me out of anonymous chats" (Roadmap 11), same as web's users/{uid}.noAnon: opted-out people are greyed in the
// picker for chats with anonymous messages On, never added to them, and can't join one (the join card says why).
export const noAnon = (id: string) => !!P()[id]?.noAnon;
export function setNoAnon(v: boolean) {
  store.people = { ...P(), [ME]: { ...P()[ME], noAnon: v } };
  note(v ? "You're left out of anonymous chats" : 'You can join anonymous chats again');
}
const setMine = (friends: string[]) => { store.people = { ...P(), [ME]: { ...P()[ME], friends } }; };
export let friendNote = '';
const note = (m: string) => { friendNote = m; emit(); setTimeout(() => { if (friendNote === m) { friendNote = ''; emit(); } }, 2200); };
// Adding someone who hasn't added you sends a request; in this preview they add you back after a moment.
export function addFriend(id: string) {
  const back = addedBy(id, ME);
  setMine([...new Set([...P()[ME].friends, id])]);
  store.hidden = store.hidden.filter((x) => x !== id);
  note(back ? `You and ${P()[id].name} are friends` : `Request sent to ${P()[id].name}`);
  if (!back) setTimeout(() => {
    if (!addedBy(ME, id) || addedBy(id, ME)) return;
    store.people = { ...P(), [id]: { ...P()[id], friends: [...P()[id].friends, ME] } };
    note(`${P()[id].name} added you back`);
  }, 2500);
}
export function cancelReq(id: string) { setMine(P()[ME].friends.filter((x) => x !== id)); note('Request canceled'); }
export function unFriend(id: string) { setMine(P()[ME].friends.filter((x) => x !== id)); store.hidden = [...new Set([...store.hidden, id])]; note(`Removed ${P()[id].name}`); }
export function ignoreReq(id: string) { store.hidden = [...new Set([...store.hidden, id])]; emit(); }
