import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { FlatList, Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import { Tap } from '@/Tap';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R, themed } from './theme';
import { ago, dkey, evIdIn, store, type Cal, type Circle, type Ev, type Post, type Trip } from './data';
import { Avatar, NameAv, ReplyIcon } from './Avatar';
import { Empty } from './Empty';
import { Initial, Profile } from './Profile';
import { addFriend, addedBy, commPeople, commWhy, addPost, delPost, likePost, liked, postWait, reportPost, reportedPosts, setHideFab, state, useStore, want } from './useStore';
import { ME } from './data';
import { AddFriends, FriendsList } from './Friends';
import { Thread } from './Thread';
import { AttachSheet, EventCard, EventChip, LinkCard } from './EventChip';
import { IdeaBox, IdeaSheet } from './Idea';
import { NewEvent } from './Calendar';
import * as S from './useStore';

// Home page (middle tab): a Twitter-like text feed for your circles, matching web's drawHome().
const CIRC: Record<Circle, string> = { friends: 'Friends', community: 'Community' };
const MAX = 500;

function PostRow({ p, onOpen, onReport, onMake, flash }: { p: Post; onOpen: () => void; onReport: () => void; onMake: () => void; flash: (m: string) => void }) {
  const [sure, setSure] = useState(false);
  const anon = p.mode === 'anon';
  const lk = !!liked[p.id];
  const rn = p.replies || 0;
  const rep = !!reportedPosts[p.id];
  return (
    <Tap style={st.post} onPress={onOpen} accessibilityLabel={`Post. ${rn} repl${rn === 1 ? 'y' : 'ies'}. Open replies`}>
      {anon ? (
        <Avatar seed={p.seed || 0} size={42} />
      ) : (
        <NameAv name={p.name} size={42} />
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={st.meta}>
          <Text style={st.who} numberOfLines={1}>{anon ? p.alias : p.name}</Text>
          {anon ? <Text style={st.badge}> Anon </Text> : null}
          <Text style={st.ctag}> {CIRC[p.circle]} </Text>
          <Text style={st.tm}>· {ago(p.ts)}</Text>
        </View>
        {p.text ? <Text style={st.txt}>{p.text}</Text> : null}
        {p.kind === 'idea' ? <IdeaBox p={p} onMake={onMake} flash={flash} /> : null}
        {p.event ? <EventChip id={p.event} flash={flash} /> : null}
        {!p.event && evIdIn(p.text) ? <LinkCard id={evIdIn(p.text)!} /> : null}
        <View style={st.acts}>
          <Tap haptic="thud" style={st.act} onPress={() => likePost(p.id)} accessibilityRole="button" accessibilityState={{ selected: lk }} accessibilityLabel={`Like. ${p.likes} like${p.likes === 1 ? '' : 's'}`}>
            <Text style={[st.heart, lk && { color: C.o2 }]}>{lk ? '♥' : '♡'}</Text>
            <Text style={[st.actT, lk && { color: C.o2 }]}>{p.likes}</Text>
          </Tap>
          <Tap style={st.act} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Reply. ${rn} repl${rn === 1 ? 'y' : 'ies'}`}>
            <ReplyIcon color={C.mut} />
            <Text style={st.actT}>{rn}</Text>
          </Tap>
          {p.mine ? (
            <Tap
              style={st.act}
              accessibilityRole="button"
              onPress={() => {
                if (!sure) {
                  setSure(true);
                  setTimeout(() => setSure(false), 3000);
                } else delPost(p.id);
              }}>
              <Text style={[st.actT, sure && { color: C.o2 }]}>{sure ? 'Tap again to delete' : 'Delete'}</Text>
            </Tap>
          ) : (
            <Tap style={st.act} onPress={rep ? undefined : onReport} disabled={rep} accessibilityRole="button">
              <Text style={st.actT}>{rep ? 'Reported' : 'Report'}</Text>
            </Tap>
          )}
        </View>
      </View>
    </Tap>
  );
}

// An upcoming event in the Home feed (web's homeEv()): who it's open to + host (alias for Anon, name otherwise), then the event card.
function HomeEvent({ e, flash }: { e: Ev; flash: (m: string) => void }) {
  const host = e.mode === 'anon' ? e.alias || 'Anon' : e.name || 'a friend';
  return (
    <View style={st.hev}>
      <Text style={st.hevk} numberOfLines={1}>📅 Coming up · {CIRC[e.circle]} · hosted by {host}</Text>
      <View style={st.hevc}>
        <EventCard id={e.id} onOpen={S.openEvent} flash={flash} wide />
      </View>
    </View>
  );
}
// Plans on Home (web's homePlans()/homePlan()): trips posted and calendars shared in the last 7 days (trip not over yet),
// for the circle you're viewing, newest first, max 4. Always named, never what anyone is doing. Tap → Calendar on that day.
type Plan = { k: 'trip'; tr: Trip; ts: number; day: string } | { k: 'cal'; c: Cal; ts: number; day: string };
const fmtDay = (k: string) => new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
const fmtRange = (a: string, b: string) => {
  const x = new Date(a + 'T12:00'), y = new Date(b + 'T12:00'), mo = (d: Date) => d.toLocaleDateString([], { month: 'short' });
  if (a === b) return `${mo(x)} ${x.getDate()}`;
  return x.getMonth() === y.getMonth() && x.getFullYear() === y.getFullYear() ? `${mo(x)} ${x.getDate()}-${y.getDate()}` : `${mo(x)} ${x.getDate()} – ${mo(y)} ${y.getDate()}`;
};
function homePlans(): Plan[] {
  const tk = dkey(Date.now()), since = Date.now() - 7 * 864e5, inC = (c?: Circle) => (c || 'friends') === state.circle;
  const tr: Plan[] = store.trips.filter((t) => t.to >= tk && t.ts >= since && inC(t.circle)).map((t) => ({ k: 'trip', tr: t, ts: t.ts, day: t.from > tk ? t.from : tk }));
  const ca: Plan[] = store.cals.filter((c) => c.ts >= since && inC(c.circle)).map((c) => ({ k: 'cal', c, ts: c.ts, day: c.busy.find((d) => d >= tk) || tk }));
  return [...tr, ...ca].sort((a, b) => b.ts - a.ts).slice(0, 4);
}
function HomePlan({ x }: { x: Plan }) {
  const tk = dkey(Date.now());
  let ic: string, who: string, rest: string, sub: string, circ: Circle;
  if (x.k === 'trip') {
    const t = x.tr;
    ic = '✈️'; circ = t.circle || 'friends'; who = t.mine ? 'You' : t.name;
    rest = (t.mine ? ' are' : ' is') + ' away ' + fmtRange(t.from, t.to);
    sub = (t.place ? t.place + ' · ' : '') + 'Tap to plan around it';
  } else {
    const c = x.c, n = c.busy.filter((d) => d >= tk).length;
    ic = '🗓️'; circ = c.circle; who = c.mine ? 'You' : c.name;
    rest = ' shared ' + (c.mine ? 'your' : 'their') + ' calendar with ' + CIRC[c.circle];
    sub = (n ? n + ' busy day' + (n > 1 ? 's' : '') + ' ahead' : 'Free on every day shared') + ' · Busy only, never the plan';
  }
  return (
    <Tap style={st.hplan} onPress={() => S.openDay(x.day)} accessibilityRole="button" accessibilityLabel={`${who}${rest}. Open Calendar on ${fmtDay(x.day)}`}>
      <Text style={{ fontSize: 22 }}>{ic}</Text>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={st.hps} numberOfLines={1}>Plans · {CIRC[circ]} · {ago(x.ts)}</Text>
        <Text style={st.hpm}><Text style={{ fontFamily: F[700] }}>{who}</Text>{rest}</Text>
        <Text style={st.hps} numberOfLines={1}>{sub}</Text>
      </View>
      <Text style={st.hpa}>›</Text>
    </Tap>
  );
}
type Item = { t: 'p'; p: Post } | { t: 'e'; e: Ev } | { t: 'l'; l: Plan };

// Community people strip (web's #commPpl): who isn't your friend yet and why they're here, with + Add.
function CommPeople({ onFind }: { onFind: () => void }) {
  const ids = commPeople();
  if (!ids.length) return null;
  return (
    <View style={st.cm}>
      <View style={st.cmHead}>
        <Text style={st.cmT}>Your community · {ids.length}</Text>
        <Tap onPress={onFind} accessibilityRole="button"><Text style={st.cmL}>Find people</Text></Tap>
      </View>
      <FlatList
        horizontal
        data={ids}
        keyExtractor={(id) => id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10, paddingHorizontal: 16, paddingBottom: 14 }}
        renderItem={({ item: id }) => {
          const sent = addedBy(ME, id), n = store.people[id].name;
          return (
            <View style={st.cmCard}>
              <NameAv name={n} size={48} />
              <Text style={st.cmN} numberOfLines={1}>{n}</Text>
              <Text style={st.cmW} numberOfLines={2}>{commWhy(id)}</Text>
              <Tap haptic="thud" style={[sent ? st.ghost : st.pri, st.cmB]} disabled={sent} onPress={() => addFriend(id)} accessibilityRole="button" accessibilityLabel={(sent ? 'Requested ' : 'Add ') + n}>
                <Text style={[sent ? st.ghostT : st.priT, { fontSize: 13, color: sent ? C.mut : '#fff' }]}>{sent ? 'Requested' : '+ Add'}</Text>
              </Tap>
            </View>
          );
        }}
      />
    </View>
  );
}

function ReportSheet({ p, onClose, onDone }: { p: Post | null; onClose: () => void; onDone: () => void }) {
  return (
    <Modal visible={!!p} transparent animationType="fade" onRequestClose={onClose}>
      <Tap flat style={st.sheet} onPress={onClose}>
        <Tap flat style={st.box} onPress={() => {}}>
          <Text style={st.sh}>Report post?</Text>
          <Text style={st.sp}>It gets flagged for review. Whoever posted it won't know it was you.</Text>
          <Text style={st.quote} numberOfLines={4}>{p?.text || p?.idea?.title}</Text>
          <Tap style={[st.pri, { alignItems: 'center' }]} onPress={() => { if (p) reportPost(p.id); onDone(); }} accessibilityRole="button"><Text style={st.priT}>Report</Text></Tap>
          <Tap style={[st.ghost, { marginTop: 8, alignItems: 'center' }]} onPress={onClose} accessibilityRole="button"><Text style={st.ghostT}>Cancel</Text></Tap>
        </Tap>
      </Tap>
    </Modal>
  );
}

export function Home() {
  useStore();
  const ins = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [prof, setProf] = useState(false);
  const [thread, setThread] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const comm = state.circle === 'community';
  // Switching between the Friends and Community tabs closes any open thread (it belongs to the other feed).
  useEffect(() => setThread(null), [state.circle]);
  const [rep, setRep] = useState<Post | null>(null);
  const [ev, setEv] = useState<string | null>(null);
  const [attach, setAttach] = useState(false);
  const [newEv, setNewEv] = useState<string | null>(null);
  const [ideaOpen, setIdeaOpen] = useState(false);
  const [fromIdea, setFromIdea] = useState<Post | null>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const listRef = useRef<FlatList<Item>>(null);
  const noteT = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flash = (m: string) => {
    setNote(m);
    clearTimeout(noteT.current);
    noteT.current = setTimeout(() => setNote(''), 2500);
  };
  const share = (mode: 'anon' | 'named') => {
    const t = text.trim();
    if (!t) return input.current?.focus();
    if (mode === 'named' && !state.myName) return setProf(true);
    const wait = postWait();
    if (wait) return flash(`Easy there. You can post again in ${wait}s.`);
    const alias = addPost(mode, t, ev || undefined);
    if (alias === null) return;
    setText('');
    setEv(null);
    flash(mode === 'anon' ? `Posted as ${alias}` : `Posted to ${CIRC[state.aud]}`);
  };
  // The floating + menu sits over Home, but not over a reply thread (it has its own composer).
  useEffect(() => setHideFab(!!thread), [thread]);
  useEffect(() => () => setHideFab(false), []);
  // + menu → New post: close any thread and focus the composer.
  const wantMake = want.make;
  useEffect(() => {
    if (wantMake !== 'post') return;
    want.make = null;
    setThread(null);
    setTimeout(() => input.current?.focus(), 80);
  }, [wantMake]);
  const list = store.posts.filter((p) => p.circle === state.circle);
  // Upcoming events open to this circle sit between posts: one after every second post, the rest at the end (max 4).
  const soon = Date.now() - 36e5;
  const evs = store.events.filter((e) => e.start >= soon && e.circle === state.circle).slice(0, 4);
  // New trips + shared calendars sit after every third post, the rest at the end.
  const pls = homePlans();
  const items: Item[] = [];
  list.forEach((p, i) => {
    items.push({ t: 'p', p });
    const e = i % 2 === 1 ? evs.shift() : undefined;
    if (e) items.push({ t: 'e', e });
    const l = i % 3 === 2 ? pls.shift() : undefined;
    if (l) items.push({ t: 'l', l });
  });
  evs.forEach((e) => items.push({ t: 'e', e }));
  pls.forEach((l) => items.push({ t: 'l', l }));

  const header = (
    <View>
      <View style={st.head}>
        <View style={{ flex: 1 }}>
          <Text style={st.title}>{CIRC[state.circle]}</Text>
          <Text style={st.sub}>{comm ? 'Friends of friends and people near you' : 'People you added'}</Text>
        </View>
        <Tap accessibilityLabel="Your profile" onPress={() => setProf(true)}>
          <Initial size={40} />
        </Tap>
      </View>
      <View style={st.comp}>
        <TextInput
          ref={input}
          style={st.ta}
          value={text}
          onChangeText={setText}
          placeholder={comm ? 'Say something to your community…' : "What's going on? Only your friends see it."}
          placeholderTextColor={C.mut}
          maxLength={MAX}
          multiline
          accessibilityLabel="New post"
        />
        {ev ? <EventChip id={ev} onRemove={() => setEv(null)} /> : null}
        <View style={st.crow}>
          <Tap style={st.aud} onPress={() => setAttach(true)} accessibilityRole="button" accessibilityLabel={ev ? 'Change attached event' : 'Attach event'}>
            <Text style={st.audT}>📅 {ev ? 'Change' : 'Event'}</Text>
          </Tap>
          <Tap style={st.aud} onPress={() => setIdeaOpen(true)} accessibilityRole="button" accessibilityLabel="Ask Would you go?">
            <Text style={st.audT}>🙋 Would you go?</Text>
          </Tap>
          {text.length > 400 ? <Text style={[st.cnt, text.length > 480 && { color: C.o2 }]}>{MAX - text.length} left</Text> : null}
          <View style={st.btns}>
            <Tap haptic="thud" style={st.ghost} onPress={() => share('anon')} accessibilityRole="button">
              <Text style={st.ghostT}>Post as Anon</Text>
            </Tap>
            <Tap haptic="thud" style={st.pri} onPress={() => share('named')} accessibilityRole="button">
              <Text style={st.priT}>Post as me</Text>
            </Tap>
          </View>
        </View>
        <Text style={st.hint}>{note || (comm ? 'Goes to your Community. ' : 'Only your friends see this. ') + 'Anon posts get a fresh secret name and never show yours.'}</Text>
      </View>
      {comm ? <CommPeople onFind={() => setAddOpen(true)} /> : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <Profile open={prof} onClose={() => setProf(false)} />
      <Modal visible={addOpen} animationType="slide" onRequestClose={() => setAddOpen(false)}>
        <AddFriends onClose={() => setAddOpen(false)} onList={() => { setAddOpen(false); setListOpen(true); }} />
      </Modal>
      <Modal visible={listOpen} animationType="slide" onRequestClose={() => setListOpen(false)}>
        <FriendsList onClose={() => setListOpen(false)} onAdd={() => { setListOpen(false); setAddOpen(true); }} />
      </Modal>
      <AttachSheet open={attach} onClose={() => setAttach(false)} onPick={(id) => { setEv(id); setAttach(false); }} onNew={() => { setAttach(false); setNewEv(dkey(Date.now())); }} />
      <NewEvent
        day={newEv}
        pre={fromIdea ? { title: fromIdea.idea?.title, place: fromIdea.idea?.place, circle: fromIdea.circle } : undefined}
        onClose={() => { setNewEv(null); setFromIdea(null); }}
        onDone={(_start, msg) => {
          setNewEv(null);
          if (fromIdea) {
            S.ideaMade(fromIdea.id, S.lastEv);
            setFromIdea(null);
            flash(msg + ' · linked to your idea');
          } else {
            setEv(S.lastEv);
            flash(msg + ' · attached');
          }
        }}
        flash={flash}
      />
      <IdeaSheet open={ideaOpen} onClose={() => setIdeaOpen(false)} onDone={(m) => { setIdeaOpen(false); flash(m); }} flash={flash} />
      <ReportSheet p={rep} onClose={() => setRep(null)} onDone={() => { setRep(null); flash('Reported. Thanks for keeping it kind.'); }} />
      {thread ? <Thread pid={thread} onBack={() => setThread(null)} onProfile={() => setProf(true)} onReport={setRep} /> : <FlatList
        data={items}
        keyExtractor={(x) => (x.t === 'p' ? 'p' + x.p.id : x.t === 'e' ? 'e' + x.e.id : 'l' + (x.l.k === 'trip' ? x.l.tr.id : x.l.c.id))}
        ref={listRef}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 20 }}
        renderItem={({ item }) =>
          item.t === 'e' ? (
            <HomeEvent e={item.e} flash={flash} />
          ) : item.t === 'l' ? (
            <HomePlan x={item.l} />
          ) : (
            <PostRow p={item.p} onOpen={() => setThread(item.p.id)} onReport={() => setRep(item.p)} onMake={() => { setFromIdea(item.p); setNewEv(dkey(Date.now())); }} flash={flash} />
          )
        }
        ListEmptyComponent={
          <Empty
            icon="📝"
            title={`Nothing in ${CIRC[state.circle]} yet`}
            text="Say something to your people. Post as yourself or as Anon."
            btn="Write a post"
            onPress={() => input.current?.focus()}
          />
        }
      />}
      {thread ? null : (
        // Thumb dock (Bradley 2026-12-18), like web's #homeDock: Write to the tab's circle, next to the + button (the tabs pick the circle).
        <View style={st.dock}>
          <View style={st.drow}>
            <Tap style={st.dwrite} onPress={() => { listRef.current?.scrollToOffset({ offset: 0, animated: true }); setTimeout(() => input.current?.focus(), 150); }} accessibilityRole="button" accessibilityLabel={'Write a post to ' + CIRC[state.circle]}>
              <Text style={st.dwriteT}>✏️ Write to {CIRC[state.circle]}</Text>
            </Tap>
          </View>
        </View>
      )}
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 },
  title: { fontSize: 26, fontFamily: F[800], color: C.ink, letterSpacing: -0.4 },
  sub: { fontSize: 13, fontFamily: F[600], color: C.mut, marginTop: 2 },
  dwrite: { flex: 1, height: 44, borderRadius: 22, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  dwriteT: { fontFamily: F[700], fontSize: 15, color: C.ink },
  cm: { borderBottomWidth: 1, borderBottomColor: C.line, marginBottom: 4 },
  cmHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  cmT: { fontFamily: F[700], fontSize: 14, color: C.ink },
  cmL: { fontFamily: F[700], fontSize: 13, color: C.o2 },
  cmCard: { width: 132, alignItems: 'center', gap: 4, paddingVertical: 14, paddingHorizontal: 10, borderRadius: 18, backgroundColor: C.soft },
  cmN: { fontFamily: F[700], fontSize: 14, color: C.ink, maxWidth: '100%' },
  cmW: { fontFamily: F[400], fontSize: 11.5, color: C.mut, textAlign: 'center', minHeight: 28 },
  cmB: { minHeight: 32, alignSelf: 'stretch', alignItems: 'center', paddingHorizontal: 10 },
  dock: { borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.pane, paddingHorizontal: 12, paddingVertical: 8 },
  drow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 74 },
  dnav: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  seg: { flex: 1, minWidth: 0, flexDirection: 'row', backgroundColor: C.soft, borderRadius: 999, padding: 3, height: 44 },
  segB: { flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  segOn: { backgroundColor: C.o, shadowColor: C.o, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  segT: { fontFamily: F[700], fontSize: 13, color: C.mut },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center' },
  chipT: { fontFamily: F[600], fontSize: 14, color: C.ink },
  comp: { marginHorizontal: 16, marginBottom: 14, backgroundColor: C.pane, borderWidth: 1, borderColor: C.line, borderRadius: R, padding: 12, paddingBottom: 10 },
  ta: { minHeight: 70, maxHeight: 220, fontFamily: F[400], fontSize: 16, color: C.ink, textAlignVertical: 'top', padding: 4 },
  crow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  aud: { minHeight: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center' },
  audT: { fontFamily: F[600], fontSize: 13, color: C.o2 },
  cnt: { fontFamily: F[600], fontSize: 12, color: C.mut },
  btns: { flexDirection: 'row', gap: 8, marginLeft: 'auto' },
  ghost: { minHeight: 40, paddingHorizontal: 16, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center' },
  ghostT: { fontFamily: F[600], fontSize: 15, color: C.ink },
  pri: { minHeight: 40, paddingHorizontal: 16, borderRadius: 999, backgroundColor: C.o, justifyContent: 'center' },
  priT: { fontFamily: F[700], fontSize: 15, color: '#fff' },
  hint: { fontFamily: F[400], fontSize: 12, color: C.mut, marginTop: 8, marginHorizontal: 4 },
  post: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: 1, borderTopColor: C.line },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  who: { fontFamily: F[700], fontSize: 14, color: C.ink, flexShrink: 1 },
  badge: { fontFamily: F[600], fontSize: 12, color: C.o, backgroundColor: C.soft, borderRadius: 999, overflow: 'hidden' },
  ctag: { fontFamily: F[600], fontSize: 11, color: C.mut, borderWidth: 1, borderColor: C.line, borderRadius: 999, overflow: 'hidden' },
  tm: { fontFamily: F[400], fontSize: 13, color: C.mut },
  txt: { fontFamily: F[400], fontSize: 16, color: C.ink, marginTop: 4, marginBottom: 2, lineHeight: 22 },
  acts: { flexDirection: 'row', gap: 2, marginLeft: -10 },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 10 },
  heart: { fontSize: 18, color: C.mut },
  actT: { fontFamily: F[600], fontSize: 14, color: C.mut },
  sheet: { flex: 1, backgroundColor: C.dim, alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { backgroundColor: C.pane, borderRadius: R, padding: 22, width: '100%', maxWidth: 340 },
  sh: { fontSize: 20, fontFamily: F[800], color: C.ink, textAlign: 'center' },
  sp: { color: C.mut, fontFamily: F[400], fontSize: 14, marginTop: 4, marginBottom: 14, textAlign: 'center' },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12, marginBottom: 8 },
  optT: { fontFamily: F[700], fontSize: 16, color: C.ink },
  optD: { fontFamily: F[400], fontSize: 13, color: C.mut, marginTop: 2 },
  hev: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, borderTopWidth: 1, borderTopColor: C.line },
  hevk: { fontFamily: F[700], fontSize: 12, color: C.mut, marginBottom: 8 },
  hplan: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, marginVertical: 10, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line, borderRadius: 18, backgroundColor: C.pane },
  hps: { fontFamily: F[400], fontSize: 12, color: C.mut },
  hpm: { fontFamily: F[400], fontSize: 15, color: C.ink },
  hpa: { fontFamily: F[400], fontSize: 22, color: C.mut },
  hevc: { borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.them, overflow: 'hidden' },
  quote: { fontFamily: F[400], fontSize: 14, color: C.ink, backgroundColor: C.soft, borderRadius: 14, padding: 12, marginBottom: 14 },
}));
