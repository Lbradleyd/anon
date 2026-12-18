import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C, F } from './theme';
import { setTab, startMake, useStore, want, type Make } from './useStore';

// Floating + button (bottom right on Calendar, Home and Messages), matching web's #fab + fabMenu().
// One place to create anything: New post, New chat, New event, New friend (placeholder for now).
const OPTS: [Make | 'friend', string, string, string][] = [
  ['post', '📝', 'New post', 'Share with Friends or Community'],
  ['chat', '💬', 'New chat', 'Start a group chat with secret names'],
  ['event', '📅', 'New event', 'Plan something and collect RSVPs'],
  ['friend', '👋', 'New friend', 'Coming soon'],
];

export function Fab() {
  useStore();
  const [open, setOpen] = useState<null | 'menu' | 'friend'>(null);
  if (want.hideFab) return null;
  const pick = (k: Make | 'friend') => {
    if (k === 'friend') return setOpen('friend');
    setOpen(null);
    startMake(k);
  };
  return (
    <>
      <Pressable style={({ pressed }) => [st.fab, pressed && { opacity: 0.85 }]} onPress={() => setOpen('menu')} accessibilityRole="button" accessibilityLabel="Create" accessibilityState={{ expanded: open === 'menu' }}>
        <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" style={open ? { transform: [{ rotate: '45deg' }] } : undefined}>
          <Path d="M12 5v14M5 12h14" />
        </Svg>
      </Pressable>
      <Modal visible={open !== null} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={st.back} onPress={() => setOpen(null)}>
          <Pressable style={st.box} onPress={() => {}}>
            {open === 'friend' ? (
              <>
                <Text style={st.wave}>👋</Text>
                <Text style={[st.h, { textAlign: 'center' }]}>Add a friend</Text>
                <Text style={st.p}>Friend lists are coming soon: add people once and pick them for Friends or Community.</Text>
                <Text style={st.p}>For now, open a chat and share its invite link.</Text>
                <View style={st.btns}>
                  <Pressable style={[st.btn, st.ghost]} onPress={() => setOpen(null)}><Text style={st.ghostT}>Done</Text></Pressable>
                  <Pressable style={[st.btn, st.pri]} onPress={() => { setOpen(null); setTab('msgs'); }}><Text style={st.priT}>Go to Messages</Text></Pressable>
                </View>
              </>
            ) : (
              <>
                <Text style={st.h}>Create</Text>
                {OPTS.map(([k, ic, t, sub]) => (
                  <Pressable key={k} style={({ pressed }) => [st.opt, pressed && { borderColor: C.o }]} onPress={() => pick(k)} accessibilityRole="button" accessibilityLabel={`${t}. ${sub}`}>
                    <View style={st.ic}><Text style={{ fontSize: 22 }}>{ic}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={st.ot}>{t}</Text>
                      <Text style={st.os}>{sub}</Text>
                    </View>
                  </Pressable>
                ))}
                <Pressable style={[st.btn, st.ghost, { marginTop: 4 }]} onPress={() => setOpen(null)}><Text style={st.ghostT}>Cancel</Text></Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const st = StyleSheet.create({
  fab: { position: 'absolute', right: 18, bottom: 18, width: 58, height: 58, borderRadius: 29, backgroundColor: C.o, alignItems: 'center', justifyContent: 'center', shadowColor: C.o, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,.6)', alignItems: 'center', justifyContent: 'center', padding: 16 },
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
});
