import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tap } from '@/Tap';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { C, F, themed } from './theme';
import { setTab, state, unread, useStore, type TabKey } from './useStore';

// Bottom tab bar: Chats · Friends · Community · Calendar (Bradley 2026-12-18), matching web's #tabs.
const ICONS: Record<TabKey, (c: string, w: number) => ReactElement> = {
  cal: (c, w) => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <Rect x={3} y={5} width={18} height={16} rx={3} />
      <Path d="M3 10h18M8 3v4M16 3v4" />
    </Svg>
  ),
  friends: (c, w) => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={9} cy={8} r={3.5} />
      <Path d="M2.5 20v-1a6.5 6.5 0 0 1 13 0v1" />
      <Circle cx={17} cy={9} r={2.6} />
      <Path d="M17.5 14.2A5 5 0 0 1 21.5 19v1" />
    </Svg>
  ),
  comm: (c, w) => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={12} r={9} />
      <Path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </Svg>
  ),
  msgs: (c, w) => (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" />
    </Svg>
  ),
};
const TABS: [TabKey, string][] = [['msgs', 'Chats'], ['friends', 'Friends'], ['comm', 'Community'], ['cal', 'Calendar']];

export function TabBar() {
  const s = useStore();
  const ins = useSafeAreaInsets();
  const dot = Object.keys(s.mine).some((id) => s.chats[id] && unread(id) > 0);
  return (
    <View style={[st.bar, { paddingBottom: Math.max(ins.bottom, 4) }]} accessibilityRole="tablist">
      {TABS.map(([t, label]) => {
        const on = state.tab === t || (state.tab === 'home' && t === (state.circle === 'community' ? 'comm' : 'friends'));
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
