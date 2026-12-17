import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, F, R } from './theme';
import { cov, dkey, store, type Ev } from './data';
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

const st = StyleSheet.create({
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
  sheet: { flex: 1, backgroundColor: 'rgba(0,0,0,.6)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { backgroundColor: C.pane, borderRadius: R, padding: 22, width: '100%', maxWidth: 360 },
  sh: { fontSize: 20, fontFamily: F[800], color: C.ink, textAlign: 'center' },
  sp: { color: C.mut, fontFamily: F[400], fontSize: 14, marginTop: 4, marginBottom: 14, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 14, borderWidth: 1, borderColor: C.line, marginBottom: 8 },
  pri: { minHeight: 44, borderRadius: 999, backgroundColor: C.o, justifyContent: 'center', alignItems: 'center', marginTop: 6 },
  priT: { fontFamily: F[700], fontSize: 15, color: '#fff' },
  ghost: { minHeight: 44, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  ghostT: { fontFamily: F[600], fontSize: 15, color: C.ink },
});
