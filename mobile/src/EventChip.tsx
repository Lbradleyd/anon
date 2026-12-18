import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, F, R, themed } from './theme';
import { cov, dkey, store, type Ev, type Rsvp } from './data';
import { CoverArt } from './Calendar';
import { myRsvp, openEvent, setRsvp } from './useStore';

// A post's linked event, matching web's evChip(): date block, title, time · place, a Going toggle with the count.
// Tapping the chip opens the event on the Calendar page. RSVPs here are the same counts as on Calendar.
const fmtTime = (t: number) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const fmtShort = (t: number) => new Date(t).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

export function EventChip({ id, onRemove, flash }: { id: string; onRemove?: () => void; flash?: (m: string) => void }) {
  const e = store.events.find((x) => x.id === id);
  if (!e)
    return (
      <View style={[st.chip, { opacity: 0.7 }]}>
        <Text style={st.gone}>📅 This event was deleted</Text>
        {onRemove ? <Pressable onPress={onRemove} hitSlop={8} accessibilityLabel="Remove event"><Text style={st.x}>×</Text></Pressable> : null}
      </View>
    );
  const d = new Date(e.start);
  const mine = myRsvp[e.id]?.k;
  const past = e.start < Date.now() - 36e5;
  const going = mine === 'going';
  const toggle = () => {
    setRsvp(e.id, going ? null : { k: 'going', named: !!myRsvp[e.id]?.named });
    flash?.(going ? 'RSVP removed' : "You're going 🎉");
  };
  return (
    <Pressable style={st.chip} onPress={onRemove ? undefined : () => openEvent(e.id)} accessibilityRole="button" accessibilityLabel={`Event: ${e.title}, ${fmtShort(e.start)} ${fmtTime(e.start)}. ${e.going} going. Open on Calendar`}>
      <View style={st.date}>
        <Text style={st.mon}>{d.toLocaleDateString([], { month: 'short' }).toUpperCase()}</Text>
        <Text style={st.day}>{d.getDate()}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={st.title} numberOfLines={1}>{cov(e)[0] + ' ' + e.title}</Text>
        <Text style={st.sub} numberOfLines={1}>{fmtShort(e.start)} · {fmtTime(e.start)}{e.place ? ' · ' + e.place : ''}</Text>
      </View>
      {onRemove ? (
        <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button" accessibilityLabel="Remove event"><Text style={st.x}>×</Text></Pressable>
      ) : (
        <Pressable style={[st.go, going && { backgroundColor: C.o }]} onPress={past ? undefined : toggle} disabled={past} accessibilityRole="button" accessibilityState={{ selected: going }} accessibilityLabel={`Going. ${e.going}`}>
          <Text style={[st.goT, going && { color: '#fff' }]}>{going ? '✓ Going' : mine ? (mine === 'maybe' ? 'Maybe' : "Can't") : 'Going'} · {e.going}</Text>
        </Pressable>
      )}
    </Pressable>
  );
}

// Share card: what an event link unfurls into in chats, posts and replies, and the "Link preview" in the event sheet (web's linkCard()).
// Only public event details: cover, title, when, place, circle, going count. `still` = preview only (not tappable).
export function LinkCard({ id, still, onOpen }: { id: string; still?: boolean; onOpen?: (id: string) => void }) {
  const e = store.events.find((x) => x.id === id);
  if (!e) return <View style={[lc.card, lc.gone]}><Text style={lc.goneT}>📅 Anon event · no longer available</Text></View>;
  const circ = e.circle === 'community' ? 'Community' : 'Friends';
  return (
    <Pressable disabled={still} onPress={() => (onOpen || openEvent)(e.id)} style={lc.card} accessibilityRole={still ? undefined : 'link'} accessibilityLabel={`Event link: ${e.title}, ${fmtShort(e.start)} ${fmtTime(e.start)}. ${e.going} going${still ? '' : '. Open on Calendar'}`}>
      <View>
        <CoverArt cover={e.cover} h={84} flat />
        <Text style={lc.go}>{e.going ? `${e.going} going` : 'Be the first to go'}</Text>
      </View>
      <View style={lc.body}>
        <View style={lc.dom}><View style={lc.dot} /><Text style={lc.domT}>{`ANON · ${circ.toUpperCase()} EVENT`}</Text></View>
        <Text style={lc.t} numberOfLines={1}>{e.title}</Text>
        <Text style={lc.s} numberOfLines={1}>{fmtShort(e.start)}, {fmtTime(e.start)}{e.place ? ' · ' + e.place : ''}</Text>
      </View>
    </Pressable>
  );
}
const lc = themed(() => StyleSheet.create({
  card: { marginTop: 8, width: '100%', maxWidth: 300, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.pane, overflow: 'hidden' },
  gone: { padding: 10 },
  goneT: { fontFamily: F[600], fontSize: 13, color: C.mut },
  go: { position: 'absolute', right: 8, bottom: 8, backgroundColor: 'rgba(0,0,0,0.5)', color: '#fff', fontFamily: F[700], fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  body: { paddingHorizontal: 12, paddingTop: 9, paddingBottom: 11, gap: 2 },
  dom: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 14, height: 14, borderRadius: 4, backgroundColor: C.o },
  domT: { fontFamily: F[700], fontSize: 11, letterSpacing: 0.5, color: C.mut },
  t: { fontFamily: F[800], fontSize: 15, color: C.ink },
  s: { fontFamily: F[400], fontSize: 13, color: C.mut },
}));

// "Attach event" picker for the post composer (same as web's attachSheet()): your upcoming events first
// (hosting or RSVP'd), then the rest, plus "+ New event".
export function AttachSheet({ open, onClose, onPick, onNew }: { open: boolean; onClose: () => void; onPick: (id: string) => void; onNew: () => void }) {
  const tk = dkey(Date.now());
  const up = store.events.filter((e) => dkey(e.start) >= tk);
  const yours = (e: Ev) => !!e.mine || !!myRsvp[e.id];
  const list = [...up.filter(yours), ...up.filter((e) => !yours(e))].slice(0, 12);
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.sheet} onPress={onClose}>
        <Pressable style={st.box} onPress={() => {}}>
          <Text style={st.sh}>Attach an event</Text>
          <Text style={st.sp}>Your post shows the event with its date and a Going button.</Text>
          <ScrollView style={{ maxHeight: 320 }}>
            {list.length ? list.map((e) => {
              const d = new Date(e.start);
              return (
                <Pressable key={e.id} style={st.row} onPress={() => onPick(e.id)} accessibilityRole="button" accessibilityLabel={`Attach ${e.title}`}>
                  <View style={st.date}>
                    <Text style={st.mon}>{d.toLocaleDateString([], { month: 'short' }).toUpperCase()}</Text>
                    <Text style={st.day}>{d.getDate()}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={st.title} numberOfLines={1}>{cov(e)[0] + ' ' + e.title}</Text>
                    <Text style={st.sub} numberOfLines={1}>{fmtTime(e.start)}{e.place ? ' · ' + e.place : ''}{yours(e) ? (e.mine ? ' · Yours' : ' · RSVP’d') : ''}</Text>
                  </View>
                </Pressable>
              );
            }) : <Text style={[st.sp, { marginBottom: 8 }]}>No upcoming events yet. Make one.</Text>}
          </ScrollView>
          <Pressable style={st.pri} onPress={onNew} accessibilityRole="button"><Text style={st.priT}>+ New event</Text></Pressable>
          <Pressable style={st.ghost} onPress={onClose} accessibilityRole="button"><Text style={st.ghostT}>Cancel</Text></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Event card in a chat, matching web's evCard(): cover, title, date, place and Going / Maybe / Can't
// with the same counts as Calendar (counts only; a name shows only if you ticked "Show my name" there).
const RS: [Rsvp, string][] = [['going', 'Going'], ['maybe', 'Maybe'], ['cant', "Can't"]];
export function EventCard({ id, title, onOpen, flash, wide }: { id: string; title?: string; onOpen: (id: string) => void; flash?: (m: string) => void; wide?: boolean }) {
  const e = store.events.find((x) => x.id === id);
  if (!e) return <Text style={[st.gone, { padding: 12, minWidth: 200 }]}>📅 {title ? `"${title}" was deleted` : 'This event was deleted'}</Text>;
  const mine = myRsvp[e.id];
  const past = e.start < Date.now() - 36e5;
  const label = `Event: ${e.title}, ${fmtShort(e.start)} ${fmtTime(e.start)}. Open on Calendar`;
  return (
    <View style={wide ? { width: '100%' } : { width: 260 }}>
      <Pressable onPress={() => onOpen(e.id)} accessibilityRole="button" accessibilityLabel={label}>
        <CoverArt cover={e.cover} h={96} pill="📅 Event" flat />
      </Pressable>
      <View style={{ padding: 12 }}>
        <Pressable onPress={() => onOpen(e.id)} accessibilityRole="button" accessibilityLabel={label}>
          <Text style={st.cT}>{e.title}</Text>
        </Pressable>
        <Text style={st.sub}>{fmtShort(e.start)} · {fmtTime(e.start)}</Text>
        {e.place ? <Text style={st.sub}>📍 {e.place}</Text> : null}
        <View style={st.rs} accessibilityRole="radiogroup" accessibilityLabel={'RSVP to ' + e.title}>
          {RS.map(([k, l]) => {
            const on = mine?.k === k;
            return (
              <Pressable
                key={k}
                style={[st.rb, on && { backgroundColor: C.o }, past && { opacity: 0.5 }]}
                disabled={past}
                onPress={() => {
                  setRsvp(e.id, on ? null : { k, named: !!mine?.named });
                  flash?.(on ? 'RSVP removed' : k === 'going' ? "You're going 🎉" : k === 'maybe' ? 'Marked maybe' : "Marked can't make it");
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: past }}
                accessibilityLabel={`${l}. ${e[k] || 0}`}>
                <Text style={[st.rbT, on && { color: '#fff' }]}>{l}</Text>
                <Text style={[st.rbN, on && { color: '#fff' }]}>{e[k] || 0}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={st.foot}>{past ? 'This event has passed' : 'Counts only · tap the cover for the guest list'}</Text>
      </View>
    </View>
  );
}

// "Send an event" from the chat + menu (web's chatEvSheet()): pick one of your upcoming events (or make one),
// then Send as Anon (alias only) or Send as me (name only).
export function ChatEventSheet({ open, pre, canAnon, off, onClose, onSend, onNew }: { open: boolean; pre?: string; canAnon: boolean; off?: boolean; onClose: () => void; onSend: (id: string, mode: 'anon' | 'named') => void; onNew: () => void }) {
  const tk = dkey(Date.now());
  const up = store.events.filter((e) => dkey(e.start) >= tk);
  const yours = (e: Ev) => !!e.mine || !!myRsvp[e.id];
  const list = [...up.filter(yours), ...up.filter((e) => !yours(e))].slice(0, 12);
  const [pick, setPick] = useState<string | null>(null);
  const [was, setWas] = useState(false);
  if (open !== was) { setWas(open); if (open) setPick(pre || null); }
  const sel = pick && list.some((e) => e.id === pick) ? pick : list[0]?.id || null;
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.sheet} onPress={onClose}>
        <Pressable style={st.box} onPress={() => {}} accessibilityLabel="Send an event">
          <Text style={st.sh}>Send an event</Text>
          <Text style={st.sp}>Everyone here can RSVP right in the chat. Counts match Calendar, never who.</Text>
          <ScrollView style={{ maxHeight: 300 }}>
            {list.length ? list.map((e) => {
              const d = new Date(e.start), on = sel === e.id;
              return (
                <Pressable key={e.id} style={[st.row, on && { borderColor: C.o2, borderWidth: 2 }]} onPress={() => setPick(e.id)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${e.title}, ${fmtShort(e.start)} ${fmtTime(e.start)}`}>
                  <View style={st.date}>
                    <Text style={st.mon}>{d.toLocaleDateString([], { month: 'short' }).toUpperCase()}</Text>
                    <Text style={st.day}>{d.getDate()}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={st.title} numberOfLines={1}>{cov(e)[0] + ' ' + e.title}</Text>
                    <Text style={st.sub} numberOfLines={1}>{fmtTime(e.start)}{e.place ? ' · ' + e.place : ''}{yours(e) ? (e.mine ? ' · Yours' : ' · RSVP’d') : ''}</Text>
                  </View>
                </Pressable>
              );
            }) : <Text style={[st.sp, { marginBottom: 8 }]}>No upcoming events yet. Make one.</Text>}
          </ScrollView>
          <Pressable style={st.ghost} onPress={onNew} accessibilityRole="button"><Text style={st.ghostT}>+ New event</Text></Pressable>
          {off ? (
            <Pressable style={[st.pri, !sel && { opacity: 0.45 }]} disabled={!sel} onPress={() => sel && onSend(sel, 'named')} accessibilityRole="button" accessibilityLabel="Send"><Text style={st.priT}>Send</Text></Pressable>
          ) : (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable style={[st.pri, { flex: 1 }, (!canAnon || !sel) && { opacity: 0.45 }]} disabled={!canAnon || !sel} onPress={() => sel && onSend(sel, 'anon')} accessibilityRole="button" accessibilityLabel="Send as Anon"><Text style={st.priT}>Send as Anon</Text></Pressable>
            <Pressable style={[st.outB, { flex: 1 }, !sel && { opacity: 0.45 }]} disabled={!sel} onPress={() => sel && onSend(sel, 'named')} accessibilityRole="button" accessibilityLabel="Send as me"><Text style={st.outT}>Send as me</Text></Pressable>
          </View>
          )}
          <Pressable style={st.ghost} onPress={onClose} accessibilityRole="button"><Text style={st.ghostT}>Cancel</Text></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const st = themed(() => StyleSheet.create({
  cT: { fontFamily: F[800], fontSize: 17, color: C.ink },
  rs: { flexDirection: 'row', gap: 6, marginTop: 10, marginBottom: 6 },
  rb: { flex: 1, minHeight: 46, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  rbT: { fontFamily: F[700], fontSize: 14, color: C.ink },
  rbN: { fontFamily: F[600], fontSize: 12, color: C.mut },
  foot: { fontFamily: F[400], fontSize: 12, color: C.mut },
  outB: { minHeight: 44, borderRadius: 999, borderWidth: 1.5, borderColor: C.o, justifyContent: 'center', alignItems: 'center', marginTop: 6 },
  outT: { fontFamily: F[700], fontSize: 15, color: C.o },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, marginBottom: 4, padding: 8, paddingRight: 10, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.pane },
  date: { width: 42, height: 44, borderRadius: 12, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  mon: { fontFamily: F[700], fontSize: 10, color: C.o2, letterSpacing: 0.5 },
  day: { fontFamily: F[800], fontSize: 18, color: C.ink, lineHeight: 20 },
  title: { fontFamily: F[700], fontSize: 15, color: C.ink },
  sub: { fontFamily: F[400], fontSize: 13, color: C.mut, marginTop: 1 },
  go: { minHeight: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center' },
  goT: { fontFamily: F[700], fontSize: 13, color: C.ink },
  x: { fontSize: 22, color: C.mut, paddingHorizontal: 6 },
  gone: { flex: 1, fontFamily: F[600], fontSize: 14, color: C.mut, paddingVertical: 6 },
  sheet: { flex: 1, backgroundColor: C.dim, alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { backgroundColor: C.pane, borderRadius: R, padding: 22, width: '100%', maxWidth: 360 },
  sh: { fontSize: 20, fontFamily: F[800], color: C.ink, textAlign: 'center' },
  sp: { color: C.mut, fontFamily: F[400], fontSize: 14, marginTop: 4, marginBottom: 14, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 14, borderWidth: 1, borderColor: C.line, marginBottom: 8 },
  pri: { minHeight: 44, borderRadius: 999, backgroundColor: C.o, justifyContent: 'center', alignItems: 'center', marginTop: 6 },
  priT: { fontFamily: F[700], fontSize: 15, color: '#fff' },
  ghost: { minHeight: 44, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  ghostT: { fontFamily: F[600], fontSize: 15, color: C.ink },
}));
