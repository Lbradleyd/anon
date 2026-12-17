import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, F } from './theme';
import type { Msg } from './data';

// Message type registry: same shape as web's `renderers` in index.html.
//   text: { text }   poll: { q, opts: 2-4 strings, text: q }   unknown types render a placeholder.
// Games plug in here later.
type R = (m: Msg, mine: boolean) => ReactElement;
export const renderers: Record<string, R> = {
  text: (m, mine) => <Text style={[st.bT, mine && { color: '#fff' }]}>{m.text}</Text>,
  poll: (m) => {
    const o = (m.opts || []).slice(0, 4);
    return (
      <View accessibilityLabel={'Poll: ' + (m.q || '')}>
        <Text style={st.pk}>📊 POLL</Text>
        <Text style={st.pq}>{m.q || m.text}</Text>
        {o.map((t, i) => (
          <View key={i} style={st.opt}>
            <Text style={st.optT}>{t}</Text>
            <Text style={st.optN}>0</Text>
          </View>
        ))}
        <Text style={st.pf}>{o.length} options · voting opens soon</Text>
      </View>
    );
  },
};
const unknown: R = () => <Text style={[st.bT, { color: C.mut }]}>This message needs a newer version of Anon</Text>;
export const renderBody = (m: Msg, mine: boolean) => (renderers[m.type || 'text'] || unknown)(m, mine);
// Bubble style per type: polls get a card instead of a filled bubble.
export const isCard = (m: Msg) => m.type !== 'text' && !!m.type;
export const preview = (m: Pick<Msg, 'type' | 'q' | 'text'>) => (m.type === 'poll' ? '📊 ' + (m.q || '') : m.text || '');

const st = StyleSheet.create({
  bT: { fontFamily: F[400], fontSize: 16, color: C.ink, lineHeight: 22 },
  pk: { fontFamily: F[700], fontSize: 11, letterSpacing: 0.6, color: C.o2 },
  pq: { fontFamily: F[700], fontSize: 16, color: C.ink, marginTop: 2, marginBottom: 4 },
  opt: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, backgroundColor: C.soft, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginTop: 6, minWidth: 200 },
  optT: { fontFamily: F[400], fontSize: 15, color: C.ink, flexShrink: 1 },
  optN: { fontFamily: F[600], fontSize: 13, color: C.mut },
  pf: { fontFamily: F[400], fontSize: 12, color: C.mut, marginTop: 8 },
});
