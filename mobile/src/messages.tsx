import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tap } from '@/Tap';
import { C, F, themed } from './theme';
import { evIdIn, type Msg } from './data';

// Message type registry: same shape as web's `renderers` in index.html.
//   text: { text }   poll: { q, opts: 2-4 strings, text: q }   event: { ev: event id, title, text: '📅 ' + title }
//   unknown types render a placeholder.
// Games plug in here later.
// Ctx lets interactive types (polls now, games later) act without importing the store.
// ev renders an event card from the live event (src/EventChip.tsx), so this file never imports the store.
export type Ctx = { owner: boolean; pick?: number; vote: (i: number) => void; close: () => void; ev?: (m: Msg) => ReactElement; link?: (id: string) => ReactElement };
type R = (m: Msg, mine: boolean, x?: Ctx) => ReactElement;
export const renderers: Record<string, R> = {
  event: (m, mine, x) => (x?.ev ? x.ev(m) : <Text style={[st.bT, mine && { color: '#fff' }]}>{'📅 ' + (m.title || '')}</Text>),
  // text with an event link unfurls into a share card under it (ctx.link renders it; web's linkCard())
  text: (m, mine, x) => {
    const t = <Text style={[st.bT, mine && { color: '#fff' }]}>{m.text}</Text>;
    const id = evIdIn(m.text);
    return id && x?.link ? <View style={{ minWidth: 220 }}>{t}{x.link(id)}</View> : t;
  },
  poll: (m, mine, x) => {
    const o = (m.opts || []).slice(0, 4);
    const v = o.map((_, i) => Math.max(0, m.v?.[i] || 0));
    const tot = v.reduce((a, b) => a + b, 0);
    const shut = !!m.closed;
    const pick = x?.pick;
    const canClose = !!x && (mine || x.owner) && !shut;
    return (
      <View accessibilityLabel={'Poll: ' + (m.q || '')}>
        <Text style={st.pk}>{shut ? '📊 POLL · CLOSED' : '📊 POLL'}</Text>
        <Text style={st.pq}>{m.q || m.text}</Text>
        {o.map((t, i) => {
          const pct = tot ? Math.round((v[i] * 100) / tot) : 0, on = pick === i;
          return (
            <Tap haptic="thud"
              key={i}
              style={[st.opt, on && st.optOn]}
              disabled={!x || shut}
              onPress={() => x?.vote(i)}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: !x || shut }}
              accessibilityLabel={`${t}: ${v[i]} vote${v[i] === 1 ? '' : 's'}${on ? ', your vote' : ''}`}>
              <View style={[st.bar, shut && st.barShut, { width: `${pct}%` }]} />
              <Text style={[st.optT, on && { fontFamily: F[700] }]}>{(on ? '✓ ' : '') + t}</Text>
              <Text style={st.optN}>{tot ? `${v[i]} · ${pct}%` : '0'}</Text>
            </Tap>
          );
        })}
        <View style={st.pfRow}>
          <Text style={st.pf}>
            {`${tot} vote${tot === 1 ? '' : 's'} · ` + (shut ? 'voting closed' : pick !== undefined ? 'tap another to change' : 'tap to vote') + ' · counts only'}
          </Text>
          {canClose ? (
            <Tap onPress={x!.close} accessibilityRole="button" hitSlop={8}>
              <Text style={st.close}>Close poll</Text>
            </Tap>
          ) : null}
        </View>
      </View>
    );
  },
};
const unknown: R = () => <Text style={[st.bT, { color: C.mut }]}>This message needs a newer version of Anon</Text>;
export const renderBody = (m: Msg, mine: boolean, x?: Ctx) => (renderers[m.type || 'text'] || unknown)(m, mine, x);
// Bubble style per type: polls get a card instead of a filled bubble.
export const isCard = (m: Msg) => m.type !== 'text' && !!m.type;
export const preview = (m: Pick<Msg, 'type' | 'q' | 'text' | 'title'>) => (m.type === 'poll' ? '📊 ' + (m.q || '') : m.type === 'event' ? '📅 ' + (m.title || '') : m.text || '');

const st = themed(() => StyleSheet.create({
  bT: { fontFamily: F[400], fontSize: 16, color: C.ink, lineHeight: 22 },
  pk: { fontFamily: F[700], fontSize: 11, letterSpacing: 0.6, color: C.o2 },
  pq: { fontFamily: F[700], fontSize: 16, color: C.ink, marginTop: 2, marginBottom: 4 },
  opt: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, backgroundColor: C.soft, borderRadius: 12, borderWidth: 1, borderColor: 'transparent', paddingHorizontal: 12, paddingVertical: 8, marginTop: 6, minWidth: 200, overflow: 'hidden' },
  optOn: { borderColor: C.o2 },
  bar: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(225,29,46,0.28)' },
  barShut: { backgroundColor: 'rgba(140,140,140,0.25)' },
  pfRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  close: { fontFamily: F[600], fontSize: 12, color: C.o },
  optT: { fontFamily: F[400], fontSize: 15, color: C.ink, flexShrink: 1 },
  optN: { fontFamily: F[600], fontSize: 13, color: C.mut },
  pf: { fontFamily: F[400], fontSize: 12, color: C.mut, flexShrink: 1 },
}));
