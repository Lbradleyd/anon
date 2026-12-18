import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { C, HUES, MIN, R, F, themed } from '@/theme';
import { ME, ago } from '@/data';
import { Initial, Profile } from '@/Profile';
import { Empty } from '@/Empty';
import { Home } from '@/Home';
import { Calendar } from '@/Calendar';
import { TabBar } from '@/TabBar';
import { Fab } from '@/Fab';
import { NewChat } from '@/NewChat';
import { feedIds, inPeople, markRead, memN, noAnon, setTest, startLive, state, typing, unread, useStore, want } from '@/useStore';

// Live dot: pulses a soft red ring like web's .ldot (still when Reduce Motion is on).
function LiveDot() {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (still) return;
      loop = Animated.loop(Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(a, { toValue: 0, duration: 1000, useNativeDriver: true }),
      ]));
      loop.start();
    });
    return () => loop?.stop();
  }, [a]);
  return (
    <View style={st.liveW} pointerEvents="none">
      <Animated.View style={[st.ring, { opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0, 0.25] }), transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }) }] }]} />
      <View style={st.live} />
    </View>
  );
}

// Unread count pill: red gradient, matching web's .un.
function Pill({ n }: { n: number }) {
  return (
    <View style={st.un}>
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 10 10">
        <Defs>
          <LinearGradient id="un" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={C.o2} />
            <Stop offset="1" stopColor={C.pk} />
          </LinearGradient>
        </Defs>
        <Rect width="10" height="10" fill="url(#un)" />
      </Svg>
      <Text style={st.unT}>{n > 99 ? '99+' : n}</Text>
    </View>
  );
}

// Three pages with a bottom tab bar: Calendar (left) · Home (middle, landing) · Messages (right). Matches web's #tabs.
export default function Index() {
  useStore();
  if (!state.user) return <Redirect href="/login" />;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1 }}>
        {state.tab === 'home' ? <Home /> : state.tab === 'cal' ? <Calendar /> : <Feed />}
        <Fab />
      </View>
      <TabBar />
    </View>
  );
}

// Messages page: brand header with a compact compose (pencil) button that opens the people picker, then the chat list (no code box: people are added by name).
function Feed() {
  const s = useStore();
  const ins = useSafeAreaInsets();
  const [prof, setProf] = useState(false);
  const [compose, setCompose] = useState(false);
  // Back on the feed: no chat is open, so pills count again. Start the simulated live activity once.
  useEffect(() => {
    markRead(null);
    startLive();
  }, []);
  // The floating + menu asked for a new chat: open the people picker.
  const wantMake = want.make;
  useEffect(() => {
    if (wantMake !== 'chat') return;
    want.make = null;
    setCompose(true);
  }, [wantMake]);
  const ids = feedIds()
    .sort((a, b) => (s.chats[b].lastTs || s.chats[b].createdAt) - (s.chats[a].lastTs || s.chats[a].createdAt));

  const made = (id: string) => {
    setCompose(false);
    router.push(`/chat/${id}`);
  };

  if (!state.user) return <Redirect href="/login" />;

  return (
    <View style={[st.wrap, { paddingTop: ins.top }]}>
      <Profile open={prof} onClose={() => setProf(false)} />
      <View style={st.head}>
        <Text style={st.brand}>anon</Text>
        <View style={st.acts}>
          <Pressable style={st.ghost} onPress={() => setTest(!state.test)}>
            <Text style={st.ghostT}>Test mode: {state.test ? 'on' : 'off'}</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="New chat"
            accessibilityState={{ expanded: compose }}
            style={[st.cbtn, compose && { backgroundColor: C.o }]}
            onPress={() => setCompose(!compose)}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={compose ? '#fff' : C.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6" />
              <Path d="M17.5 2.5a2.1 2.1 0 0 1 3 3L12 14l-4 1 1-4z" />
            </Svg>
          </Pressable>
          <Pressable accessibilityLabel="Your profile" onPress={() => setProf(true)}>
            <Initial size={40} />
          </Pressable>
        </View>
      </View>

      <Modal visible={compose} transparent animationType="fade" onRequestClose={() => setCompose(false)}>
        <Pressable style={st.back} onPress={() => setCompose(false)}>
          <Pressable style={st.box} onPress={() => {}}>
            {compose ? <NewChat onClose={() => setCompose(false)} onMade={made} /> : null}
          </Pressable>
        </Pressable>
      </Modal>

      <Text style={st.lt}>Your chats</Text>
      <FlatList
        data={ids}
        keyExtractor={(id) => id}
        contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 92 }}
        ListEmptyComponent={<Empty icon="💬" title="No chats yet" text="Pick a few friends and start one. Chats friends add you to show up here." btn="Start a chat" onPress={() => setCompose(true)} />}
        renderItem={({ item: id }) => {
          const c = s.chats[id];
          let n = 0;
          for (const ch of id) n += ch.charCodeAt(0);
          const u = unread(id);
          const live = (c.here || 0) > 0;
          return (
            <Pressable
              style={({ pressed }) => [st.card, pressed && { backgroundColor: C.soft }]}
              onPress={() => router.push({ pathname: '/chat/[id]', params: s.mine[id] ? { id } : { id, invited: '1' } })}
              accessibilityLabel={`${c.name}${u ? `, ${u} unread` : ''}${live ? ', live now' : ''}`}>
              <View>
                <View style={[st.gi, { backgroundColor: HUES[n % HUES.length] }]}>
                  <Text style={st.giT}>{c.name.trim()[0].toUpperCase()}</Text>
                </View>
                {live ? <LiveDot /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <View style={st.t}>
                  <Text style={[st.cname, u > 0 && { fontFamily: F[800] }]} numberOfLines={1}>{c.name}</Text>
                  <Text style={st.tm}>{ago(c.lastTs || c.createdAt)}</Text>
                </View>
                {!s.mine[id] ? (
                  <Text style={st.p} numberOfLines={1}><Text style={st.newT}>New</Text> · {s.people[c.addedBy || '']?.name || 'A friend'} added you{inPeople(id) && !(c.anon !== false && noAnon(ME)) ? '' : ' · tap to join'}</Text>
                ) : <Text style={[st.p, u > 0 && { color: C.ink }, !!typing[id] && st.ty]} numberOfLines={1}>
                  {memN(c) < MIN && c.anon !== false ? <Text style={st.badge}> {memN(c)}/{MIN} to unlock </Text> : null}
                  {memN(c) < MIN && c.anon !== false ? ' ' : ''}
                  {typing[id] ? 'someone is typing…' : c.lastText ? `${c.lastWho}: ${c.lastText}` : 'No messages yet'}
                </Text>}
              </View>
              {u > 0 ? <Pill n={u} /> : null}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.pane },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12 },
  brand: { fontSize: 32, fontFamily: F[800], color: C.o, letterSpacing: -0.6 },
  acts: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  ghost: { backgroundColor: C.soft, borderRadius: 999, minHeight: 40, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center' },
  ghostT: { color: C.ink, fontFamily: F[600], fontSize: 14 },
  cbtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  newbox: { marginHorizontal: 16, marginBottom: 10 },
  hint: { color: C.mut, fontFamily: F[400], fontSize: 12, marginTop: 6, marginHorizontal: 4 },
  row: { flexDirection: 'row', gap: 8 },
  input: { backgroundColor: C.pane, borderWidth: 2, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, minHeight: 46, fontFamily: F[400], fontSize: 16, color: C.ink },
  pri: { flexShrink: 0, backgroundColor: C.o, borderRadius: 999, paddingHorizontal: 18, justifyContent: 'center', alignItems: 'center', minHeight: 46 },
  priT: { color: '#fff', fontFamily: F[700], fontSize: 16 },
  out: { flexShrink: 0, borderWidth: 2, borderColor: C.o, borderRadius: 999, paddingHorizontal: 18, justifyContent: 'center', alignItems: 'center', minHeight: 46 },
  outT: { color: C.o, fontFamily: F[700], fontSize: 16 },
  lt: { fontSize: 13, color: C.mut, fontFamily: F[600], paddingHorizontal: 18, paddingVertical: 6 },
  empty: { color: C.mut, fontFamily: F[400], fontSize: 14, padding: 12, textAlign: 'center' },
  card: { flexDirection: 'row', gap: 12, alignItems: 'center', borderRadius: 16, padding: 10, minHeight: 68 },
  gi: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  giT: { color: '#fff', fontFamily: F[800], fontSize: 18 },
  ty: { fontStyle: 'italic' },
  t: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  cname: { fontFamily: F[700], fontSize: 16, color: C.ink, flexShrink: 1 },
  tm: { color: C.mut, fontFamily: F[400], fontSize: 12 },
  p: { color: C.mut, fontFamily: F[400], fontSize: 14, marginTop: 2 },
  un: { minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  unT: { color: '#fff', fontFamily: F[700], fontSize: 12 },
  liveW: { position: 'absolute', right: -2, bottom: -2, width: 14, height: 14 },
  ring: { position: 'absolute', left: -4, top: -4, width: 22, height: 22, borderRadius: 11, backgroundColor: C.o2 },
  live: { width: 14, height: 14, borderRadius: 7, backgroundColor: C.o2, borderWidth: 2.5, borderColor: C.pane },
  newT: { color: C.o2, fontFamily: F[700] },
  back: { flex: 1, backgroundColor: C.dim, alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { width: '100%', maxWidth: 420, backgroundColor: C.pane, borderRadius: 24, padding: 20 },
  badge: { color: C.o, backgroundColor: C.soft, fontFamily: F[600], fontSize: 12 },
}));
