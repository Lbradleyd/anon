import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tap } from '@/Tap';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { C, F, themed } from './theme';
import { setTab, state, unread, useStore, type Tab } from './useStore';

// Bottom tab bar: Calendar (left) · Home (middle) · Messages (right), matching web's #tabs.
const ICONS: Record<Tab, (c: string, w: number) => ReactElement> = {
  cal: (c, w) => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3} y={5} width={18} height={16} rx={3} />
      <Path d="M3 10h18M8 3v4M16 3v4" />
    </Svg>
  ),
  home: (c, w) => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
    </Svg>
  ),
  msgs: (c, w) => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" />
    </Svg>
  ),
};
const TABS: [Tab, string][] = [['cal', 'Calendar'], ['home', 'Home'], ['msgs', 'Messages']];

export function TabBar() {
  const s = useStore();
  const ins = useSafeAreaInsets();
  const dot = Object.keys(s.mine).some((id) => s.chats[id] && unread(id) > 0);
  return (
    <View style={[st.bar, { paddingBottom: Math.max(ins.bottom, 4) }]} accessibilityRole="tablist">
      {TABS.map(([t, label]) => {
        const on = state.tab === t;
        const c = on ? C.o2 : C.mut;
        return (
          <Tap key={t} style={st.tab} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label + (t === 'msgs' && dot ? ', new messages' : '')}>
            {ICONS[t](c, on ? 2.6 : 2)}
            <Text style={[st.lbl, { color: c }]}>{label}</Text>
            {t === 'msgs' && dot ? <View style={st.dot} /> : null}
          </Tap>
        );
      })}
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: C.pane, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 4, paddingHorizontal: 8 },
  tab: { flex: 1, maxWidth: 150, alignItems: 'center', justifyContent: 'center', minHeight: 54, gap: 2 },
  lbl: { fontFamily: F[600], fontSize: 12 },
  dot: { position: 'absolute', top: 6, left: '50%', marginLeft: 7, width: 10, height: 10, borderRadius: 5, backgroundColor: C.o2, borderWidth: 2, borderColor: C.pane },
}));
