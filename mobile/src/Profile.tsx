import { useId, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { C, R, F, getMode, setMode, themed } from '@/theme';
import { ME } from '@/data';
import { logout, myFriends, noAnon, reqsIn, setName, setNoAnon, state, useStore } from '@/useStore';
import { AddFriends, FriendsList } from '@/Friends';

// Profile sheet from the user icon (matches web profile()): initial on the red gradient, masked number, Edit name, Log out.
export const maskPh = (p: string) => '+1 ••• ••• ' + (p || '').slice(-4);

export function Initial({ size, name }: { size: number; name?: string }) {
  const n = name || state.user?.name || state.myName || '?';
  const id = 'ug' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.o, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={C.o} />
            <Stop offset="1" stopColor={C.pk} />
          </LinearGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${id})`} />
      </Svg>
      <Text style={{ color: '#fff', fontFamily: F[800], fontSize: size * 0.42 }}>{n[0].toUpperCase()}</Text>
    </View>
  );
}

export function Profile({ open, onClose }: { open: boolean; onClose: () => void }) {
  useStore();
  const [edit, setEdit] = useState<string | null>(null);
  const [nameErr, setNameErr] = useState('');
  const [view, setView] = useState<null | 'list' | 'add'>(null);
  const u = state.user;
  const close = () => {
    setEdit(null);
    setNameErr('');
    setView(null);
    onClose();
  };
  // Same as web: empty → "Add a name"; saved names show on Send as me only.
  const saveName = () => {
    const n = (edit || '').trim();
    if (!n) return setNameErr('Add a name');
    setName(n);
    close();
  };
  if (!u) return null;
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={st.sheet} onPress={close}>
        <Pressable style={[st.box, view && st.wide]} onPress={() => {}}>
          {view === 'list' ? <FriendsList onClose={close} onAdd={() => setView('add')} /> : view === 'add' ? <AddFriends onClose={close} onList={() => setView('list')} /> : <>
          <Initial size={68} />
          <Text style={st.h}>{u.name}</Text>
          <Text style={st.p}>{maskPh(u.phone)} · stays private</Text>
          {edit === null ? (
            <View style={st.col}>
              <Pressable style={st.ghost} onPress={() => setEdit(u.name)}>
                <Text style={st.ghostT}>Edit name</Text>
              </Pressable>
              <Pressable style={st.ghost} onPress={() => setView('list')} accessibilityLabel="Your friends">
                <Text style={st.ghostT}>Friends · {myFriends().length}{reqsIn().length ? ` · ${reqsIn().length} new` : ''}</Text>
              </Pressable>
              <Pressable style={st.tog} onPress={() => setNoAnon(!noAnon(ME))} accessibilityRole="switch" accessibilityState={{ checked: noAnon(ME) }} accessibilityLabel="Leave me out of anonymous chats">
                <View style={{ flex: 1 }}>
                  <Text style={st.togT}>Leave me out of anonymous chats</Text>
                  <Text style={st.togS}>{noAnon(ME) ? "Friends can't add you to chats with anonymous messages On, and you can't join one." : 'Off: friends can add you to any chat.'}</Text>
                </View>
                <View style={[st.sw, noAnon(ME) && st.swOn]}><View style={[st.knob, noAnon(ME) && st.knobOn]} /></View>
              </Pressable>
              <Pressable
                style={st.tog}
                onPress={() => setMode(getMode() === 'light' ? 'dark' : 'light')}
                accessibilityRole="switch"
                accessibilityState={{ checked: getMode() === 'light' }}
                accessibilityLabel="Light mode">
                <View style={{ flex: 1 }}>
                  <Text style={st.togT}>Light mode</Text>
                  <Text style={st.togS}>{getMode() === 'light' ? 'On: white pages, red accents.' : 'Off: black pages (the default).'}</Text>
                </View>
                <View style={[st.sw, getMode() === 'light' && st.swOn]}><View style={[st.knob, getMode() === 'light' && st.knobOn]} /></View>
              </Pressable>
              <Pressable style={st.out} onPress={() => (close(), logout())}>
                <Text style={st.outT}>Log out</Text>
              </Pressable>
            </View>
          ) : (
            <View style={st.col}>
              <TextInput
                style={st.in}
                value={edit}
                onChangeText={(v) => (setEdit(v), setNameErr(''))}
                maxLength={24}
                autoFocus
                placeholder="First name"
                placeholderTextColor={C.mut}
                onSubmitEditing={() => saveName()}
                accessibilityLabel="Your name"
              />
              {!!nameErr && <Text style={st.err} accessibilityRole="alert">{nameErr}</Text>}
              <Text style={st.hint}>Shown only when you tap Send as me. Anon messages never use it.</Text>
              <View style={st.row2}>
                <Pressable style={[st.ghost, { flex: 1 }]} onPress={() => (setEdit(null), setNameErr(''))}>
                  <Text style={st.ghostT}>Cancel</Text>
                </Pressable>
                <Pressable style={[st.pri, { flex: 1 }]} onPress={() => saveName()}>
                  <Text style={st.priT}>Save</Text>
                </Pressable>
              </View>
            </View>
          )}
          </>}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const st = themed(() => StyleSheet.create({
  sheet: { flex: 1, backgroundColor: C.dim, alignItems: 'flex-end', paddingTop: 96, paddingHorizontal: 16 },
  box: { backgroundColor: C.pane, borderRadius: R, padding: 22, width: '100%', maxWidth: 320, alignItems: 'center' },
  wide: { maxWidth: 420, alignItems: 'stretch' },
  h: { fontSize: 20, fontFamily: F[800], color: C.ink, marginTop: 10 },
  p: { color: C.mut, fontFamily: F[400], fontSize: 14, marginTop: 4, marginBottom: 14 },
  col: { alignSelf: 'stretch', gap: 8 },
  ghost: { backgroundColor: C.soft, borderRadius: 999, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  ghostT: { color: C.ink, fontFamily: F[600], fontSize: 15 },
  out: { borderRadius: 999, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.o },
  outT: { color: C.o, fontFamily: F[600], fontSize: 15 },
  err: { color: C.o2, fontFamily: F[600], fontSize: 13, textAlign: 'center' },
  hint: { color: C.mut, fontFamily: F[400], fontSize: 12, textAlign: 'center' },
  row2: { flexDirection: 'row', gap: 8 },
  tog: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 12 },
  togT: { color: C.ink, fontFamily: F[700], fontSize: 14 },
  togS: { color: C.mut, fontFamily: F[400], fontSize: 12, marginTop: 2 },
  sw: { width: 44, height: 26, borderRadius: 13, backgroundColor: C.line, padding: 3 },
  swOn: { backgroundColor: C.o },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  knobOn: { transform: [{ translateX: 18 }] },
  in: { borderWidth: 2, borderColor: C.line, backgroundColor: C.pane, borderRadius: 14, minHeight: 44, paddingHorizontal: 14, fontFamily: F[400], fontSize: 16, color: C.ink },
  pri: { backgroundColor: C.o, borderRadius: 999, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  priT: { color: '#fff', fontFamily: F[600], fontSize: 15 },
}));
