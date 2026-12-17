import { useRef, useState, type ComponentRef } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { C, F, R } from './theme';
import { ago, store, type Reply } from './data';
import { Avatar } from './Avatar';
import { Empty } from './Empty';
import { EventChip } from './EventChip';
import { IdeaBox } from './Idea';
import { addReply, delReply, replyAlias, state, useStore } from './useStore';

// Reply thread on a Home post (matches web's drawThread()). Anon replies get their own alias for this
// post, never a name; named replies show only the name.
const MAX = 300;

function Face({ anon, seed, name, size }: { anon: boolean; seed?: number; name?: string; size: number }) {
  return anon ? (
    <Avatar seed={seed || 0} size={size} />
  ) : (
    <View style={[st.nav, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[st.navT, { fontSize: size * 0.4 }]}>{(name || '?').trim()[0].toUpperCase()}</Text>
    </View>
  );
}

function ReplyRow({ pid, r }: { pid: string; r: Reply }) {
  const [sure, setSure] = useState(false);
  const anon = r.mode === 'anon';
  return (
    <View style={st.reply}>
      <Face anon={anon} seed={r.seed} name={r.name} size={34} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={st.meta}>
          <Text style={st.who} numberOfLines={1}>{anon ? r.alias : r.name}</Text>
          {anon ? <Text style={st.badge}> Anon </Text> : null}
          <Text style={st.tm}>· {ago(r.ts)}</Text>
        </View>
        <Text style={st.rtxt}>{r.text}</Text>
        {r.mine ? (
          <Pressable
            style={st.rdel}
            accessibilityRole="button"
            onPress={() => {
              if (!sure) {
                setSure(true);
                setTimeout(() => setSure(false), 3000);
              } else delReply(pid, r.id);
            }}>
            <Text style={[st.rdelT, sure && { color: C.o2 }]}>{sure ? 'Tap again to delete' : 'Delete'}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function Thread({ pid, onBack, onProfile }: { pid: string; onBack: () => void; onProfile: () => void }) {
  useStore();
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const p = store.posts.find((x) => x.id === pid);
  const list = store.replies[pid] || [];
  if (!p)
    return (
      <View style={{ flex: 1 }}>
        <Pressable style={st.back} onPress={onBack} accessibilityRole="button"><Text style={st.backT}>‹ Home</Text></Pressable>
        <Empty icon="🫥" title="Post not found" text="It may have been deleted." btn="Back to Home" onPress={onBack} />
      </View>
    );
  const anon = p.mode === 'anon';
  const n = p.replies || list.length;
  const send = (mode: 'anon' | 'named') => {
    const t = text.trim();
    if (!t) return input.current?.focus();
    if (mode === 'named' && !state.myName) return onProfile();
    const alias = addReply(pid, mode, t);
    setText('');
    setNote(mode === 'anon' ? `Replied as ${alias}` : 'Replied');
    setTimeout(() => setNote(''), 2500);
  };
  const head = (
    <View>
      <View style={st.top}>
        <Pressable style={st.back} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back to Home"><Text style={st.backT}>‹ Home</Text></Pressable>
        <Text style={st.title}>Post</Text>
        <View style={{ width: 70 }} />
      </View>
      <View style={st.op}>
        <View style={st.opHead}>
          <Face anon={anon} seed={p.seed} name={p.name} size={46} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={st.who} numberOfLines={1}>{anon ? p.alias : p.name}</Text>
            <Text style={st.tm}>{anon ? 'Anon · ' : ''}{p.circle === 'community' ? 'Community' : 'Friends'} · {ago(p.ts)}</Text>
          </View>
        </View>
        {p.text ? <Text style={st.optxt}>{p.text}</Text> : null}
        {p.kind === 'idea' ? <IdeaBox p={p} /> : null}
        {p.event ? <EventChip id={p.event} /> : null}
        <Text style={st.counts}>{p.likes} like{p.likes === 1 ? '' : 's'} · {n} repl{n === 1 ? 'y' : 'ies'}</Text>
      </View>
    </View>
  );
  const myA = replyAlias[pid];
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        data={list}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={head}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => <ReplyRow pid={pid} r={item} />}
        ListEmptyComponent={<Text style={st.none}>No replies yet. Be the first.</Text>}
        contentContainerStyle={{ paddingBottom: 12 }}
      />
      <View style={st.comp}>
        <TextInput
          ref={input}
          style={st.ta}
          value={text}
          onChangeText={setText}
          placeholder="Write a reply"
          placeholderTextColor={C.mut}
          maxLength={MAX}
          multiline
          accessibilityLabel="Reply"
        />
        <View style={st.row}>
          <Text style={st.hint} numberOfLines={1}>{note || (myA ? `Anon replies here show as ${myA.alias}` : 'Anon replies get their own secret name')}</Text>
          <Pressable style={st.ghost} onPress={() => send('anon')} accessibilityRole="button"><Text style={st.ghostT}>Anon</Text></Pressable>
          <Pressable style={st.pri} onPress={() => send('named')} accessibilityRole="button"><Text style={st.priT}>Me</Text></Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingTop: 8, paddingBottom: 6 },
  back: { minHeight: 44, minWidth: 70, paddingHorizontal: 8, justifyContent: 'center' },
  backT: { fontFamily: F[700], fontSize: 16, color: C.o2 },
  title: { fontFamily: F[800], fontSize: 18, color: C.ink },
  op: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  opHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  optxt: { fontFamily: F[400], fontSize: 19, lineHeight: 26, color: C.ink, marginTop: 10 },
  counts: { fontFamily: F[600], fontSize: 13, color: C.mut, marginTop: 10 },
  nav: { backgroundColor: C.o, alignItems: 'center', justifyContent: 'center' },
  navT: { color: '#fff', fontFamily: F[800] },
  reply: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  who: { fontFamily: F[700], fontSize: 14, color: C.ink, flexShrink: 1 },
  badge: { fontFamily: F[600], fontSize: 12, color: C.o, backgroundColor: C.soft, borderRadius: 999, overflow: 'hidden' },
  tm: { fontFamily: F[400], fontSize: 13, color: C.mut },
  rtxt: { fontFamily: F[400], fontSize: 15, lineHeight: 21, color: C.ink, marginTop: 2 },
  rdel: { alignSelf: 'flex-start', minHeight: 30, justifyContent: 'center', marginLeft: -2 },
  rdelT: { fontFamily: F[600], fontSize: 13, color: C.mut },
  none: { fontFamily: F[400], fontSize: 14, color: C.mut, textAlign: 'center', padding: 24 },
  comp: { borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.pane, padding: 10, gap: 6, borderRadius: R / 2 },
  ta: { minHeight: 40, maxHeight: 120, fontFamily: F[400], fontSize: 16, color: C.ink, paddingHorizontal: 6, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hint: { flex: 1, fontFamily: F[400], fontSize: 12, color: C.mut },
  ghost: { minHeight: 38, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center' },
  ghostT: { fontFamily: F[600], fontSize: 14, color: C.ink },
  pri: { minHeight: 38, paddingHorizontal: 16, borderRadius: 999, backgroundColor: C.o, justifyContent: 'center' },
  priT: { fontFamily: F[700], fontSize: 14, color: '#fff' },
});
