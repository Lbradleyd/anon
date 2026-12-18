import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { C, F, R, themed } from './theme';
import { type Circle, type Post } from './data';
import { EventChip } from './EventChip';
import { addIdea, ideaVote, myIv, postWait, state } from './useStore';

// "Would you go?" interest check, matching web's ideaBox() / ideaSheet().
// Counts only: the post keeps yes / no numbers, and which way you answered stays on this device.
const CIRC: Record<Circle, string> = { friends: 'Friends', community: 'Community' };

export function IdeaBox({ p, onMake, flash }: { p: Post; onMake?: () => void; flash?: (m: string) => void }) {
  const i = p.idea || { title: '', when: '', place: '' };
  const y = p.yes || 0;
  const n = p.no || 0;
  const tot = y + n;
  const pick = myIv[p.id];
  const opt = (k: 'yes' | 'no', l: string, c: number) => {
    const on = pick === k;
    const pct = tot ? Math.round((c * 100) / tot) : 0;
    return (
      <Pressable
        key={k}
        style={[st.opt, on && { borderColor: C.o2 }]}
        onPress={() => { if (ideaVote(p.id, k) === 'yes') flash?.('Counted. Nobody sees who.'); }}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${l}: ${c}${on ? ', your answer' : ''}`}>
        <View style={[st.bar, { width: `${pct}%` }]} />
        <Text style={[st.optT, on && { fontFamily: F[700] }]}>{(on ? '✓ ' : '') + l}</Text>
        <Text style={st.optN}>{c}</Text>
      </Pressable>
    );
  };
  return (
    <View style={st.box}>
      <Text style={st.k}>🙋 WOULD YOU GO?</Text>
      <Text style={st.q}>{i.title}</Text>
      {i.when || i.place ? <Text style={st.sub}>{[i.when ? '🗓 ' + i.when : '', i.place ? '📍 ' + i.place : ''].filter(Boolean).join(' · ')}</Text> : null}
      {p.made ? (
        <View>
          <Text style={st.made}>🎉 It's happening · {y} said they'd go</Text>
          <EventChip id={p.made} flash={flash} />
        </View>
      ) : (
        <View>
          <View style={st.opts} accessibilityLabel="Would you go?">
            {opt('yes', "I'd go", y)}
            {opt('no', 'Not for me', n)}
          </View>
          <View style={st.foot}>
            <Text style={st.footT}>{y} would go · counts only, never who</Text>
            {p.mine && onMake ? (
              <Pressable onPress={onMake} accessibilityRole="button" hitSlop={6}>
                <Text style={st.make}>Make it an event</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}

export function IdeaSheet({ open, onClose, onDone, flash }: { open: boolean; onClose: () => void; onDone: (msg: string) => void; flash: (m: string) => void }) {
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState('');
  const [place, setPlace] = useState('');
  const go = (mode: 'anon' | 'named') => {
    const t = title.trim();
    if (!t) return flash('Say what the idea is');
    const wait = postWait();
    if (wait) return flash(`Easy there. You can post again in ${wait}s.`);
    const aud = state.aud;
    const alias = addIdea(mode, t, when.trim(), place.trim());
    if (alias === null) return;
    setTitle('');
    setWhen('');
    setPlace('');
    onDone(alias ? `Asked as ${alias}` : 'Asked ' + CIRC[aud]);
  };
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.sheet} onPress={onClose}>
        <Pressable style={st.sbox} onPress={() => {}}>
          <Text style={st.sh}>Would you go?</Text>
          <Text style={st.sp}>Float an idea to {CIRC[state.aud]}. People tap I'd go or Not for me and see counts, never who. If enough say yes, make it an event.</Text>
          <Text style={st.flab}>Idea</Text>
          <TextInput style={st.in} value={title} onChangeText={setTitle} maxLength={60} placeholder="Cabin weekend, karaoke, pottery class…" placeholderTextColor={C.mut} autoFocus />
          <Text style={st.flab}>When</Text>
          <TextInput style={st.in} value={when} onChangeText={setWhen} maxLength={40} placeholder="When, roughly (optional)" placeholderTextColor={C.mut} />
          <Text style={st.flab}>Where</Text>
          <TextInput style={st.in} value={place} onChangeText={setPlace} maxLength={60} placeholder="Where (optional)" placeholderTextColor={C.mut} />
          <View style={st.btns}>
            <Pressable style={[st.ghost, { flex: 1 }]} onPress={() => go('anon')} accessibilityRole="button"><Text style={st.ghostT}>Ask as Anon</Text></Pressable>
            <Pressable style={[st.pri, { flex: 1 }]} onPress={() => go('named')} accessibilityRole="button"><Text style={st.priT}>Ask as me</Text></Pressable>
          </View>
          <Text style={st.hint}>Asking as Anon shows a secret name, never yours.</Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const st = themed(() => StyleSheet.create({
  box: { marginTop: 6, marginBottom: 4, padding: 12, borderWidth: 1, borderColor: C.line, borderRadius: 18, backgroundColor: C.pane },
  k: { fontFamily: F[700], fontSize: 11, letterSpacing: 0.6, color: C.o2 },
  q: { fontFamily: F[800], fontSize: 17, color: C.ink, marginTop: 2 },
  sub: { fontFamily: F[400], fontSize: 13, color: C.mut, marginTop: 2 },
  opts: { flexDirection: 'row', gap: 6, marginTop: 8, marginBottom: 8 },
  opt: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 40, paddingHorizontal: 12, borderRadius: 12, backgroundColor: C.soft, borderWidth: 1, borderColor: 'transparent', overflow: 'hidden' },
  bar: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(225,29,46,.28)' },
  optT: { fontFamily: F[400], fontSize: 15, color: C.ink },
  optN: { fontFamily: F[400], fontSize: 13, color: C.mut },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  footT: { fontFamily: F[400], fontSize: 12, color: C.mut },
  make: { fontFamily: F[700], fontSize: 13, color: C.o },
  made: { fontFamily: F[700], fontSize: 14, color: C.o2, marginTop: 8 },
  sheet: { flex: 1, backgroundColor: C.dim, alignItems: 'center', justifyContent: 'center', padding: 16 },
  sbox: { backgroundColor: C.pane, borderRadius: R, padding: 22, width: '100%', maxWidth: 360 },
  sh: { fontSize: 20, fontFamily: F[800], color: C.ink, textAlign: 'center' },
  sp: { color: C.mut, fontFamily: F[400], fontSize: 14, marginTop: 4, marginBottom: 6, textAlign: 'center' },
  flab: { fontFamily: F[700], fontSize: 12, color: C.mut, marginTop: 10, marginBottom: 4 },
  in: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, color: C.ink, fontFamily: F[400], fontSize: 16, paddingHorizontal: 12 },
  btns: { flexDirection: 'row', gap: 8, marginTop: 16 },
  ghost: { minHeight: 44, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center', alignItems: 'center' },
  ghostT: { fontFamily: F[600], fontSize: 15, color: C.ink },
  pri: { minHeight: 44, borderRadius: 999, backgroundColor: C.o, justifyContent: 'center', alignItems: 'center' },
  priT: { fontFamily: F[700], fontSize: 15, color: '#fff' },
  hint: { fontFamily: F[400], fontSize: 12, color: C.mut, marginTop: 10, textAlign: 'center' },
}));
