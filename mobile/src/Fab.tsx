import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C, F, themed } from './theme';
import { AddFriends, FriendsList } from './Friends';
import { setTab, startMake, useStore, want, type Make } from './useStore';

// Floating + button (bottom right on Calendar, Home and Messages), matching web's #fab + fabMenu().
// One place to create anything: New post, New chat, New event, New friend (Add friends sheet, src/Friends.tsx).
// Speed dial (Bradley 2026-12-18): tapping + pops four round buttons the size of the + up from it, each with a
// floating label to its left, over a blurred-dark backdrop; the + turns into a ×. Web: fabMenu() + .dial CSS.
const OPTS: [Make | 'friend', string, string, string][] = [
  ['post', '📝', 'New post', 'Share with Friends or Community'],
  ['chat', '💬', 'New chat', 'Group chat with secret names'],
  ['event', '📅', 'New event', 'Plan something, collect RSVPs'],
  ['friend', '👋', 'New friend', 'Find people and add them'],
];

const S = 58;

function Dial({ at, onPick, onClose }: { at: { x: number; y: number }; onPick: (k: Make | 'friend') => void; onClose: () => void }) {
  const fade = useRef(new Animated.Value(0)).current;
  const pops = useRef(OPTS.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => {
      if (r) { fade.setValue(1); pops.forEach((p) => p.setValue(1)); return; }
      Animated.timing(fade, { toValue: 1, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
      Animated.stagger(55, pops.map((p) => Animated.spring(p, { toValue: 1, friction: 6, tension: 140, useNativeDriver: true }))).start();
    }).catch(() => { fade.setValue(1); pops.forEach((p) => p.setValue(1)); });
  }, [fade, pops]);
  const spin = fade.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
      <Pressable style={[StyleSheet.absoluteFill, st.dim]} onPress={onClose} accessibilityLabel="Close" />
      <View style={[st.glow, { left: at.x + S / 2 - 220, top: at.y + S / 2 - 220 }]} pointerEvents="none" />
      <View style={[st.stack, { left: 0, top: at.y - OPTS.length * (S + 14) }]} pointerEvents="box-none" accessibilityRole="menu">
        {[...OPTS].reverse().map(([k, ic, t, sub], ri) => {
          const i = OPTS.length - 1 - ri;
          const p = pops[i];
          const anim = { opacity: p, transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }, { scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] };
          return (
            <Animated.View key={k} style={[st.row, { width: at.x + S }, anim]}>
              <Pressable style={({ pressed }) => [st.di, pressed && { transform: [{ scale: 1.06 }] }]} onPress={() => onPick(k)} accessibilityRole="menuitem" accessibilityLabel={`${t}. ${sub}`}>
                <View style={st.dl}>
                  <Text style={st.dlT}>{t}</Text>
                  <Text style={st.dlS}>{sub}</Text>
                </View>
                <View style={st.db}><Text style={{ fontSize: 26 }}>{ic}</Text></View>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
      <Pressable style={[st.fab, st.dx, { left: at.x, top: at.y }]} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
        <Animated.View style={{ transform: [{ rotate: spin }] }}>
          <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round"><Path d="M12 5v14M5 12h14" /></Svg>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

export function Fab() {
  useStore();
  const [open, setOpen] = useState<null | 'menu' | 'friend' | 'list'>(null);
  const [at, setAt] = useState({ x: 0, y: 0 });
  const ref = useRef<ComponentRef<typeof View>>(null);
  if (want.hideFab) return null;
  const pick = (k: Make | 'friend') => {
    if (k === 'friend') return setOpen('friend');
    setOpen(null);
    startMake(k);
  };
  const openDial = () => {
    const node = ref.current;
    if (!node) return setOpen('menu');
    node.measureInWindow((x: number, y: number) => { setAt({ x, y }); setOpen('menu'); });
  };
  return (
    <>
      <Pressable ref={ref} style={({ pressed }) => [st.fab, pressed && { opacity: 0.85 }]} onPress={openDial} accessibilityRole="button" accessibilityLabel="Create" accessibilityState={{ expanded: open === 'menu' }}>
        <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" style={open ? { transform: [{ rotate: '45deg' }] } : undefined}>
          <Path d="M12 5v14M5 12h14" />
        </Svg>
      </Pressable>
      <Modal visible={open === 'menu'} transparent animationType="none" statusBarTranslucent onRequestClose={() => setOpen(null)}>
        {open === 'menu' && <Dial at={at} onPick={pick} onClose={() => setOpen(null)} />}
      </Modal>
      <Modal visible={open === 'friend' || open === 'list'} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={st.back} onPress={() => setOpen(null)}>
          <Pressable style={st.box} onPress={() => {}}>
            {open === 'list' ? (
              <FriendsList onClose={() => setOpen(null)} onAdd={() => setOpen('friend')} />
            ) : (
              <AddFriends onClose={() => setOpen(null)} onList={() => setOpen('list')} />
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const st = themed(() => StyleSheet.create({
  fab: { position: 'absolute', right: 18, bottom: 18, width: 58, height: 58, borderRadius: 29, backgroundColor: C.o, alignItems: 'center', justifyContent: 'center', shadowColor: C.o, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  dx: { right: undefined, bottom: undefined },
  dim: { backgroundColor: 'rgba(0,0,0,.72)' },
  glow: { position: 'absolute', width: 440, height: 440, borderRadius: 220, backgroundColor: 'rgba(225,29,46,.16)' },
  stack: { position: 'absolute', gap: 14 },
  row: { alignItems: 'flex-end', height: S },
  di: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dl: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, backgroundColor: 'rgba(20,20,20,.94)', borderWidth: 1, borderColor: 'rgba(255,255,255,.08)', alignItems: 'flex-end', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  dlT: { fontFamily: F[800], fontSize: 15, color: '#fff' },
  dlS: { fontFamily: F[400], fontSize: 12, color: '#b9b9b9' },
  db: { width: S, height: S, borderRadius: S / 2, backgroundColor: '#1b1b1b', borderWidth: 2, borderColor: C.o2, alignItems: 'center', justifyContent: 'center', shadowColor: C.o, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  back: { flex: 1, backgroundColor: C.dim, alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { width: '100%', maxWidth: 380, backgroundColor: C.pane, borderRadius: 24, padding: 20 },
  h: { fontFamily: F[800], fontSize: 20, color: C.ink, marginBottom: 12 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12, marginBottom: 8 },
  ic: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  ot: { fontFamily: F[700], fontSize: 16, color: C.ink },
  os: { fontFamily: F[400], fontSize: 13, color: C.mut },
  wave: { fontSize: 44, textAlign: 'center', marginBottom: 6 },
  p: { fontFamily: F[400], fontSize: 15, color: C.mut, textAlign: 'center', marginBottom: 8 },
  btns: { flexDirection: 'row', gap: 8, marginTop: 8 },
  btn: { flex: 1, minHeight: 46, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  ghost: { backgroundColor: C.soft },
  ghostT: { fontFamily: F[700], fontSize: 15, color: C.ink },
  pri: { backgroundColor: C.o },
  priT: { fontFamily: F[700], fontSize: 15, color: '#fff' },
}));
