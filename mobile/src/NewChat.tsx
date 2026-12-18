import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { C, F, MIN, themed } from './theme';
import { Initial } from './Profile';
import { ME } from './data';
import { addPeople, createChat, fofs, myFriends, noAnon, useStore } from './useStore';

// New chat (Roadmap 10 + 11), matching web's pickPeople():
// step 1 picks people (Friends, then Friends of friends with who connects you), search, chips for who's picked;
// step 2 names the chat and picks Allow anonymous messages On / Off (nothing picked until you choose).
// addTo = an existing chat: one step, people already in it are hidden, and "Add · N" adds them (Chat info → Add people).
export function NewChat({ onClose, onMade, addTo }: { onClose: () => void; onMade: (id: string) => void; addTo?: string }) {
  const s = useStore();
  const inChat = new Set(addTo ? s.chats[addTo]?.people || [] : []);
  const [sel, setSel] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [anon, setAnon] = useState<boolean | null>(null);
  const pn = (id: string) => s.people[id]?.name || 'them';
  const toggle = (id: string) => setSel((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  // Leave me out of anonymous chats: in an On chat those people are greyed (Add people) or dropped at Create (New chat).
  const addOn = !!addTo && s.chats[addTo]?.anon !== false;
  const out = anon === true ? sel.filter(noAnon) : [];
  const meOut = noAnon(ME);
  const ok = !!name.trim() && anon !== null && !(anon && (meOut || out.length === sel.length));
  const make = () => {
    if (!ok) return;
    onMade(createChat(name.trim().slice(0, 40), sel, anon!));
  };

  if (step === 2)
    return (
      <>
        <Text style={st.step}>Step 2 of 2</Text>
        <Text style={st.h}>Name your chat</Text>
        <View style={st.who} accessibilityLabel={'With ' + sel.map(pn).join(', ')}>
          <View style={st.stack}>
            {sel.filter((id) => !out.includes(id)).slice(0, 5).map((id, i) => (
              <View key={id} style={[st.stackI, i > 0 && { marginLeft: -8 }]}><Initial size={26} name={pn(id)} /></View>
            ))}
            {sel.length - out.length > 5 ? <View style={[st.stackI, st.more, { marginLeft: -8 }]}><Text style={st.moreT}>+{sel.length - out.length - 5}</Text></View> : null}
          </View>
          <Text style={[st.p, { flex: 1, marginBottom: 0 }]}>With {sel.map((id) => pn(id) + (out.includes(id) ? ' (left out)' : '')).join(', ')}</Text>
        </View>
        <Text style={st.lab}>Name</Text>
        <TextInput style={st.in} value={name} onChangeText={setName} placeholder="Chat name, e.g. Ski trip crew" placeholderTextColor={C.mut} maxLength={40} autoFocus={!name} onSubmitEditing={make} returnKeyType="go" accessibilityLabel="Chat name" />
        <Text style={st.lab}>Allow anonymous messages</Text>
        <View accessibilityRole="radiogroup" style={{ gap: 8, alignSelf: 'stretch' }}>
          {([[true, 'On', meOut ? "You're left out of anonymous chats. Change it in your profile." : `People can send under their secret name. Unlocks at ${MIN} members.`], [false, 'Off', 'Everyone sends as themselves. Polls stay anonymous.']] as const).map(([v, t, sub]) => (
            <Pressable key={t} style={[st.opt, anon === v && st.optOn, v && meOut && { opacity: 0.45 }]} disabled={v && meOut} onPress={() => setAnon(v)} accessibilityRole="radio" accessibilityState={{ checked: anon === v, disabled: v && meOut }} accessibilityLabel={`Anonymous messages ${t}. ${sub}`}>
              <Text style={st.coi}>{v ? '🎭' : '👤'}</Text>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={st.optT}>{t}</Text>
                <Text style={st.sub}>{sub}</Text>
              </View>
              <View style={[st.rad, anon === v && st.radOn]} />
            </Pressable>
          ))}
        </View>
        {out.length ? (
          <Text style={st.warn} accessibilityLiveRegion="polite">
            {out.length === sel.length ? 'Everyone you picked is left out of anonymous chats. Pick Off, or go back and add others.' : `${out.map(pn).join(', ')} ${out.length === 1 ? 'is' : 'are'} left out of anonymous chats, so they won't be added.`}
          </Text>
        ) : null}
        <View style={st.btns}>
          <Pressable style={[st.btn, st.ghost]} onPress={() => setStep(1)}><Text style={st.ghostT}>Back</Text></Pressable>
          <Pressable style={[st.btn, st.pri, !ok && { opacity: 0.45 }]} disabled={!ok} onPress={make} accessibilityState={{ disabled: !ok }}><Text style={st.priT}>Create chat</Text></Pressable>
        </View>
      </>
    );

  const t = q.trim().toLowerCase();
  const m = (id: string) => !t || pn(id).toLowerCase().includes(t);
  const fl = myFriends().filter((id) => m(id) && !inChat.has(id)), ff = fofs().filter((x) => m(x.id) && !inChat.has(x.id));
  const add = () => {
    if (!addTo || !sel.length) return;
    addPeople(addTo, sel);
    onMade(addTo);
  };
  const Row = ({ id, sub: sub0 }: { id: string; sub: string }) => {
    const on = sel.includes(id);
    const grey = addOn && noAnon(id);
    const sub = grey ? 'Left out of anonymous chats' : sub0;
    return (
      <Pressable style={({ pressed }) => [st.row, pressed && !grey && { backgroundColor: C.soft }, grey && { opacity: 0.45 }]} disabled={grey} onPress={() => toggle(id)} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: grey }} accessibilityLabel={`${pn(id)}, ${sub}`}>
        <Initial size={38} name={pn(id)} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.name} numberOfLines={1}>{pn(id)}</Text>
          <Text style={st.sub} numberOfLines={1}>{sub}</Text>
        </View>
        <View style={[st.chk, on && st.chkOn]}>{on ? <Text style={st.chkT}>✓</Text> : null}</View>
      </Pressable>
    );
  };
  return (
    <>
      {addTo ? null : <Text style={st.step}>Step 1 of 2</Text>}
      <Text style={st.h}>{addTo ? 'Add people' : 'New chat'}</Text>
      <Text style={st.p}>{addTo ? `Add friends to ${s.chats[addTo]?.name || 'this chat'}. They're members right away and get their own secret name.` : "Pick who's in it. Everyone gets a secret name in this chat."}</Text>
      <TextInput style={st.in} value={q} onChangeText={setQ} placeholder="Search friends and friends of friends" placeholderTextColor={C.mut} autoCorrect={false} accessibilityLabel="Search people" />
      {sel.length ? (
        <View style={st.chips}>
          {sel.map((id) => (
            <Pressable key={id} style={st.chip} onPress={() => toggle(id)} accessibilityLabel={'Remove ' + pn(id)}>
              <Text style={st.chipT}>{pn(id)}  ✕</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <ScrollView style={{ maxHeight: 340, alignSelf: 'stretch' }} keyboardShouldPersistTaps="handled">
        {fl.length ? <Text style={st.h4}>Friends</Text> : null}
        {fl.map((id) => <Row key={id} id={id} sub="Friend" />)}
        {ff.length ? <Text style={st.h4}>Friends of friends</Text> : null}
        {ff.map((x) => <Row key={x.id} id={x.id} sub={'Friend of ' + x.via.map(pn).slice(0, 2).join(' and ') + (x.via.length > 2 ? ` +${x.via.length - 2}` : '')} />)}
        {!fl.length && !ff.length ? <Text style={st.none}>{t ? `No friend or friend of a friend named "${q.trim()}".` : addTo ? 'All your friends and friends of friends are already in this chat.' : 'Add friends first, then start a chat with them.'}</Text> : null}
      </ScrollView>
      <View style={st.btns}>
        <Pressable style={[st.btn, st.ghost]} onPress={onClose}><Text style={st.ghostT}>Cancel</Text></Pressable>
        <Pressable style={[st.btn, st.pri, !sel.length && { opacity: 0.45 }]} disabled={!sel.length} onPress={() => (addTo ? add() : setStep(2))}><Text style={st.priT}>{addTo ? (sel.length ? `Add · ${sel.length}` : 'Add') : sel.length ? `Next · ${sel.length}` : 'Next'}</Text></Pressable>
      </View>
    </>
  );
}

const st = themed(() => StyleSheet.create({
  h: { fontFamily: F[800], fontSize: 20, color: C.ink, marginBottom: 4, alignSelf: 'stretch' },
  p: { fontFamily: F[400], fontSize: 14, color: C.mut, marginBottom: 12, alignSelf: 'stretch' },
  lab: { fontFamily: F[600], fontSize: 13, color: C.mut, marginTop: 10, marginBottom: 4, alignSelf: 'stretch' },
  h4: { fontFamily: F[700], fontSize: 13, letterSpacing: 0.8, textTransform: 'uppercase', color: C.mut, marginTop: 14, marginBottom: 4 },
  in: { borderWidth: 2, borderColor: C.line, borderRadius: 14, minHeight: 44, paddingHorizontal: 14, fontFamily: F[400], fontSize: 16, color: C.ink, alignSelf: 'stretch' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10, alignSelf: 'stretch' },
  chip: { minHeight: 32, borderRadius: 999, backgroundColor: C.o, paddingHorizontal: 12, justifyContent: 'center' },
  chipT: { color: '#fff', fontFamily: F[600], fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, minHeight: 56, borderBottomWidth: 1, borderBottomColor: C.line },
  name: { fontFamily: F[700], fontSize: 16, color: C.ink },
  sub: { fontFamily: F[400], fontSize: 13, color: C.mut },
  chk: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  chkOn: { backgroundColor: C.o, borderColor: C.o },
  chkT: { color: '#fff', fontFamily: F[800], fontSize: 13 },
  opt: { borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  coi: { fontSize: 22 },
  rad: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.line },
  radOn: { borderWidth: 7, borderColor: C.o },
  step: { fontFamily: F[700], fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: C.o2, marginBottom: 2, alignSelf: 'stretch' },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6, marginBottom: 12, alignSelf: 'stretch' },
  stack: { flexDirection: 'row' },
  stackI: { borderWidth: 2, borderColor: C.pane, borderRadius: 15 },
  more: { width: 30, height: 30, backgroundColor: C.them, alignItems: 'center', justifyContent: 'center' },
  moreT: { fontFamily: F[700], fontSize: 11, color: C.ink },
  optOn: { borderColor: C.o, backgroundColor: C.soft },
  optT: { fontFamily: F[700], fontSize: 16, color: C.ink },
  warn: { fontFamily: F[400], fontSize: 13, color: C.mut, marginTop: 10, alignSelf: 'stretch' },
  none: { fontFamily: F[400], fontSize: 14, color: C.mut, textAlign: 'center', paddingVertical: 14, paddingHorizontal: 4 },
  btns: { flexDirection: 'row', gap: 8, marginTop: 16, alignSelf: 'stretch' },
  btn: { flex: 1, minHeight: 46, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  ghost: { backgroundColor: C.soft },
  ghostT: { fontFamily: F[700], fontSize: 15, color: C.ink },
  pri: { backgroundColor: C.o },
  priT: { fontFamily: F[700], fontSize: 15, color: '#fff' },
}));
