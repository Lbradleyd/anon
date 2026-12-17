import { useRef, useState, type ComponentRef } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R } from './theme';
import { ago, store, type Circle, type Post } from './data';
import { Avatar } from './Avatar';
import { Empty } from './Empty';
import { Initial, Profile } from './Profile';
import { addPost, delPost, likePost, liked, postWait, setAud, setCircle, state, useStore } from './useStore';

// Home page (middle tab): a Twitter-like text feed for your circles, matching web's drawHome().
const CIRC: Record<Circle, string> = { friends: 'Friends', community: 'Community' };
const MAX = 500;

function PostRow({ p }: { p: Post }) {
  const [sure, setSure] = useState(false);
  const anon = p.mode === 'anon';
  const lk = !!liked[p.id];
  return (
    <View style={st.post}>
      {anon ? (
        <Avatar seed={p.seed || 0} size={42} />
      ) : (
        <View style={st.nav}>
          <Text style={st.navT}>{(p.name || '?').trim()[0].toUpperCase()}</Text>
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={st.meta}>
          <Text style={st.who} numberOfLines={1}>{anon ? p.alias : p.name}</Text>
          {anon ? <Text style={st.badge}> Anon </Text> : null}
          <Text style={st.ctag}> {CIRC[p.circle]} </Text>
          <Text style={st.tm}>· {ago(p.ts)}</Text>
        </View>
        <Text style={st.txt}>{p.text}</Text>
        <View style={st.acts}>
          <Pressable style={st.act} onPress={() => likePost(p.id)} accessibilityRole="button" accessibilityState={{ selected: lk }} accessibilityLabel={`Like. ${p.likes} like${p.likes === 1 ? '' : 's'}`}>
            <Text style={[st.heart, lk && { color: C.o2 }]}>{lk ? '♥' : '♡'}</Text>
            <Text style={[st.actT, lk && { color: C.o2 }]}>{p.likes}</Text>
          </Pressable>
          {p.mine ? (
            <Pressable
              style={st.act}
              accessibilityRole="button"
              onPress={() => {
                if (!sure) {
                  setSure(true);
                  setTimeout(() => setSure(false), 3000);
                } else delPost(p.id);
              }}>
              <Text style={[st.actT, sure && { color: C.o2 }]}>{sure ? 'Tap again to delete' : 'Delete'}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export function Home() {
  useStore();
  const ins = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [prof, setProf] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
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
    const alias = addPost(mode, t);
    if (alias === null) return;
    setText('');
    flash(mode === 'anon' ? `Posted as ${alias}` : `Posted to ${CIRC[state.aud]}`);
  };
  const list = store.posts.filter((p) => state.circle === 'all' || p.circle === state.circle);
  const chips: [Circle | 'all', string][] = [['all', 'Everyone'], ['friends', 'Friends'], ['community', 'Community']];

  const header = (
    <View>
      <View style={st.head}>
        <Text style={st.brand}>anon</Text>
        <Pressable accessibilityLabel="Your profile" onPress={() => setProf(true)}>
          <Initial size={40} />
        </Pressable>
      </View>
      <View style={st.chips} accessibilityLabel="Show posts from">
        {chips.map(([k, l]) => {
          const on = state.circle === k;
          return (
            <Pressable key={k} style={[st.chip, on && { backgroundColor: C.o }]} onPress={() => setCircle(k)} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <Text style={[st.chipT, on && { color: '#fff' }]}>{l}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={st.comp}>
        <TextInput
          ref={input}
          style={st.ta}
          value={text}
          onChangeText={setText}
          placeholder="What's going on? Only your circles see it."
          placeholderTextColor={C.mut}
          maxLength={MAX}
          multiline
          accessibilityLabel="New post"
        />
        <View style={st.crow}>
          <Pressable style={st.aud} onPress={() => setAud(state.aud === 'friends' ? 'community' : 'friends')} accessibilityRole="button" accessibilityLabel={`Posting to ${CIRC[state.aud]}. Tap to switch circle`}>
            <Text style={st.audT}>To: {CIRC[state.aud]} ⇄</Text>
          </Pressable>
          {text.length > 400 ? <Text style={[st.cnt, text.length > 480 && { color: C.o2 }]}>{MAX - text.length} left</Text> : null}
          <View style={st.btns}>
            <Pressable style={st.ghost} onPress={() => share('anon')} accessibilityRole="button">
              <Text style={st.ghostT}>Post as Anon</Text>
            </Pressable>
            <Pressable style={st.pri} onPress={() => share('named')} accessibilityRole="button">
              <Text style={st.priT}>Post as me</Text>
            </Pressable>
          </View>
        </View>
        <Text style={st.hint}>{note || 'Anon posts get a fresh secret name and never show yours.'}</Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <Profile open={prof} onClose={() => setProf(false)} />
      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item }) => <PostRow p={item} />}
        ListEmptyComponent={
          <Empty
            icon="📝"
            title={state.circle === 'all' ? 'Nothing posted yet' : `Nothing in ${CIRC[state.circle]} yet`}
            text="Say something to your people. Post as yourself or as Anon."
            btn="Write a post"
            onPress={() => input.current?.focus()}
          />
        }
      />
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 },
  brand: { fontSize: 32, fontFamily: F[800], color: C.o, letterSpacing: -0.6 },
  chips: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingBottom: 12 },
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
  nav: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.o, alignItems: 'center', justifyContent: 'center' },
  navT: { color: '#fff', fontFamily: F[800], fontSize: 17 },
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
});
