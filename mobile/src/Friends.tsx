import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { C, F, themed } from './theme';
import { Initial } from './Profile';
import { addFriend, addedBy, cancelReq, friendNote, ignoreReq, isFriend, myFriends, mutTxt, mutualN, reqsIn, searchPeople, sentReqs, suggest, unFriend, useStore } from './useStore';
import { ME, store as S } from './data';

// Friends (Roadmap 10), matching web's friendSheet() / friendsList() / personRow().
// A row: face, name, why (Friends / Added you / N mutual friends), and the next action.
function Row({ id, inList }: { id: string; inList?: boolean }) {
  const store = useStore();
  const [sure, setSure] = useState(false);
  // Remove? / Cancel? go back after 3 seconds if not tapped again (same as web).
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3000); return () => clearTimeout(t); }, [sure]);
  const p = store.people[id];
  if (!p) return null;
  const fr = isFriend(id), sent = addedBy(ME, id) && !fr, inc = addedBy(id, ME) && !addedBy(ME, id), m = mutualN(id);
  const w = m ? ' · ' + mutTxt(id).replace('Friends with', 'with') : '';
  const sub = fr ? 'Friends' + (m ? ` · ${m} mutual` : '') : inc ? 'Added you' + w : sent ? 'Request sent' + w : m ? mutTxt(id) : 'On Anon';
  return (
    <View style={st.row}>
      <Initial size={38} name={p.name} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={st.name} numberOfLines={1}>{p.name}</Text>
        <Text style={st.sub} numberOfLines={1}>{sub}</Text>
      </View>
      {fr ? (
        inList ? (
          <Pressable style={[st.sm, sure ? st.out : st.ghost]} onPress={() => (sure ? unFriend(id) : setSure(true))} accessibilityLabel={sure ? `Confirm remove ${p.name}` : `Remove ${p.name}`}>
            <Text style={sure ? st.outT : st.ghostT}>{sure ? 'Remove?' : 'Remove'}</Text>
          </Pressable>
        ) : <Text style={st.ok}>✓ Friends</Text>
      ) : sent ? (
        <Pressable style={[st.sm, sure ? st.out : st.ghost]} onPress={() => (sure ? cancelReq(id) : setSure(true))} accessibilityLabel={sure ? `Confirm cancel request to ${p.name}` : `Requested. Cancel request to ${p.name}`}>
          <Text style={sure ? st.outT : st.ghostT}>{sure ? 'Cancel?' : 'Requested'}</Text>
        </Pressable>
      ) : inc ? (
        <>
          <Pressable style={[st.sm, st.pri]} onPress={() => addFriend(id)} accessibilityLabel={`Add back ${p.name}`}><Text style={st.priT}>Add back</Text></Pressable>
          <Pressable style={st.x} onPress={() => ignoreReq(id)} accessibilityLabel={`Ignore ${p.name}`}><Text style={st.xT}>✕</Text></Pressable>
        </>
      ) : (
        <Pressable style={[st.sm, st.pri]} onPress={() => addFriend(id)} accessibilityLabel={`Add ${p.name}`}><Text style={st.priT}>Add</Text></Pressable>
      )}
    </View>
  );
}

const Sec = ({ t, ids, inList }: { t: string; ids: string[]; inList?: boolean }) =>
  ids.length ? (
    <View>
      <Text style={st.h4}>{t} · {ids.length}</Text>
      {ids.map((id) => <Row key={id} id={id} inList={inList} />)}
    </View>
  ) : null;

// Rows you've seen stay put after you act on them (Add back → ✓ Friends, Add → Requested) until the sheet closes;
// ignored / removed people drop out (same as web's keepRows()).
function keepRows(seen: string[], ids: string[]) {
  for (const id of ids) if (!seen.includes(id)) seen.push(id);
  return seen.filter((id) => S.people[id] && !S.hidden.includes(id));
}
// Invite someone who isn't on Anon yet: the share sheet with the web link.
const invite = () => Share.share({ message: 'Join me on Anon, anonymous group chat for friends: https://claude.ai/artifact/9S6vo5sqSKc4ayAFgsWoSQ' }).catch(() => {});
const Invite = ({ t }: { t: string }) => (
  <Pressable style={st.inv} onPress={invite} accessibilityRole="button"><Text style={st.outT}>📨 {t}</Text></Pressable>
);

const Note = () => (friendNote ? <Text style={st.note} accessibilityLiveRegion="polite">{friendNote}</Text> : null);

// "Add friends" (+ menu → New friend): search by name or number, Requests, People you may know.
export function AddFriends({ onClose, onList }: { onClose: () => void; onList: () => void }) {
  useStore();
  const [q, setQ] = useState('');
  const seenRq = useRef<string[]>([]).current, seenSg = useRef<string[]>([]).current;
  const t = q.trim(), num = /^[\d\s()+.-]+$/.test(t), d = t.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  const rq = keepRows(seenRq, reqsIn()), sg = keepRows(seenSg, suggest().filter((id) => !seenRq.includes(id))), res = searchPeople(t), n = myFriends().length;
  return (
    <>
      <Text style={st.h}>Add friends</Text>
      <Text style={st.p}>Friends are mutual: you're friends once you both add each other. Your number stays private.</Text>
      <TextInput style={st.in} value={q} onChangeText={setQ} placeholder="Search by name or phone number" placeholderTextColor={C.mut} autoFocus autoCorrect={false} accessibilityLabel="Search people" />
      <ScrollView style={{ maxHeight: 360 }} keyboardShouldPersistTaps="handled">
        {t ? (
          num ? (
            d.length < 10 ? <Text style={st.none}>Type the full 10-digit number ({d.length} of 10).</Text>
              : <><Text style={st.none}>No one on Anon with that number yet.</Text><Invite t="Invite them to Anon" /></>
          ) : res.length ? <Sec t="Results" ids={res} /> : <><Text style={st.none}>No one named "{t}" yet.</Text><Invite t="Invite them to Anon" /></>
        ) : (
          <>
            <Sec t="Requests" ids={rq} />
            <Sec t="People you may know" ids={sg} />
            {!rq.length && !sg.length ? <>
              <Text style={st.none}>{n ? 'No new suggestions. Search for someone by name or number.' : 'Search for friends by name or number. Once you both add each other, friends of friends show up here.'}</Text>
              <Invite t="Invite friends to Anon" />
            </> : null}
          </>
        )}
      </ScrollView>
      <Note />
      <View style={st.btns}>
        <Pressable style={[st.btn, st.ghost]} onPress={onList}><Text style={st.ghostT}>My friends · {n}</Text></Pressable>
        <Pressable style={[st.btn, st.pri]} onPress={onClose}><Text style={st.priT}>Done</Text></Pressable>
      </View>
    </>
  );
}

// Your friends (Profile → Friends): requests on top, then friends A-Z with Remove.
export function FriendsList({ onClose, onAdd }: { onClose: () => void; onAdd: () => void }) {
  useStore();
  const [q, setQ] = useState('');
  const all = myFriends(), t = q.trim().toLowerCase(), fr = t ? all.filter((id) => S.people[id].name.toLowerCase().includes(t)) : all;
  return (
    <>
      <Text style={st.h}>Your friends</Text>
      {all.length >= 4 ? <TextInput style={st.in} value={q} onChangeText={setQ} placeholder="Search your friends" placeholderTextColor={C.mut} autoCorrect={false} accessibilityLabel="Search your friends" /> : null}
      <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
        {!t ? <Sec t="Requests" ids={reqsIn()} /> : null}
        {all.length ? (
          <View>
            <Text style={st.h4}>Friends · {all.length}</Text>
            {fr.length ? fr.map((id) => <Row key={id} id={id} inList />) : <Text style={st.none}>No friend named "{q.trim()}".</Text>}
          </View>
        ) : <Text style={st.none}>No friends yet. Add people you know and they show up here once they add you back.</Text>}
        {!t ? <Sec t="Sent" ids={sentReqs()} /> : null}
      </ScrollView>
      <Note />
      <View style={st.btns}>
        <Pressable style={[st.btn, st.ghost]} onPress={onClose}><Text style={st.ghostT}>Done</Text></Pressable>
        <Pressable style={[st.btn, st.pri]} onPress={onAdd}><Text style={st.priT}>Add friends</Text></Pressable>
      </View>
    </>
  );
}

const st = themed(() => StyleSheet.create({
  h: { fontFamily: F[800], fontSize: 20, color: C.ink, marginBottom: 4, alignSelf: 'stretch' },
  p: { fontFamily: F[400], fontSize: 14, color: C.mut, marginBottom: 12, alignSelf: 'stretch' },
  h4: { fontFamily: F[700], fontSize: 13, letterSpacing: 0.8, textTransform: 'uppercase', color: C.mut, marginTop: 16, marginBottom: 4 },
  in: { borderWidth: 2, borderColor: C.line, borderRadius: 14, minHeight: 44, paddingHorizontal: 14, fontFamily: F[400], fontSize: 16, color: C.ink, alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  name: { fontFamily: F[700], fontSize: 16, color: C.ink },
  sub: { fontFamily: F[400], fontSize: 13, color: C.mut },
  ok: { fontFamily: F[700], fontSize: 14, color: C.o2 },
  sm: { minHeight: 36, borderRadius: 999, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  x: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  xT: { color: C.mut, fontSize: 14 },
  none: { fontFamily: F[400], fontSize: 14, color: C.mut, textAlign: 'center', paddingVertical: 14, paddingHorizontal: 4 },
  note: { fontFamily: F[600], fontSize: 14, color: C.o2, textAlign: 'center', marginTop: 8 },
  btns: { flexDirection: 'row', gap: 8, marginTop: 16, alignSelf: 'stretch' },
  btn: { flex: 1, minHeight: 46, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  ghost: { backgroundColor: C.soft },
  ghostT: { fontFamily: F[700], fontSize: 15, color: C.ink },
  out: { borderWidth: 1, borderColor: C.line },
  outT: { fontFamily: F[700], fontSize: 15, color: C.pk },
  pri: { backgroundColor: C.o },
  inv: { alignSelf: 'center', minHeight: 40, borderRadius: 999, borderWidth: 2, borderColor: C.o, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', marginTop: 2, marginBottom: 6 },
  priT: { fontFamily: F[700], fontSize: 15, color: '#fff' },
}));
