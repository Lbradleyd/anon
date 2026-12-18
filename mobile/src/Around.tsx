import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tap } from '@/Tap';
import { C, F, themed } from './theme';
import { dkey, type Trip } from './data';
import { NameAv } from './Avatar';
import { store } from './data';
import { myFriends, state } from './useStore';

// Who's around (R12), matching web's aroundSec(): you + your friends + anyone with a trip coming up,
// each In town or Out of town from trips. A trip's "to" is the day they're back.
// Out of town = away today; Soon = a trip starting in the next 14 days.
export type Around = { k: string; name: string; me: boolean; now?: Trip; next?: Trip; st: 'out' | 'soon' | 'in' };

export function aroundList(): Around[] {
  const tk = dkey(Date.now()), soon = dkey(Date.now() + 14 * 864e5), P = store.people;
  const ppl = new Map<string, { k: string; name: string; me: boolean; trips: Trip[] }>();
  const add = (k: string, name: string) => { if (!ppl.has(k)) ppl.set(k, { k, name, me: k === 'me', trips: [] }); };
  add('me', 'You');
  const fr = myFriends(), byName: Record<string, string> = {};
  for (const id of fr) { add(id, P[id].name); byName['n:' + P[id].name.toLowerCase()] = id; }
  for (const t of store.trips) {
    if (t.to < tk || !t.name) continue;
    let k = t.mine ? 'me' : t.uid && P[t.uid] ? t.uid : 'n:' + t.name.toLowerCase();
    if (byName[k]) k = byName[k];
    if (k !== 'me' && !ppl.has(k) && t.from > soon) continue;
    add(k, t.name);
    ppl.get(k)!.trips.push(t);
  }
  const ord = { out: 0, soon: 1, in: 2 };
  return [...ppl.values()].map((p) => {
    const ts = [...p.trips].sort((a, b) => (a.from < b.from ? -1 : 1)), now = ts.find((t) => t.from <= tk), next = ts.find((t) => t.from > tk);
    const st: Around['st'] = now ? 'out' : next && next.from <= soon ? 'soon' : 'in';
    return { k: p.k, name: p.name, me: p.me, now, next, st };
  }).sort((a, b) => (Number(b.me) - Number(a.me)) || (ord[a.st] - ord[b.st])
    || (a.st === 'out' ? a.now!.to.localeCompare(b.now!.to) : a.st === 'soon' ? a.next!.from.localeCompare(b.next!.from) : 0)
    || a.name.localeCompare(b.name));
}

const shortDay = (k: string) => k === dkey(Date.now()) ? 'today' : k === dkey(Date.now() + 864e5) ? 'tomorrow' : new Date(k + 'T12:00').toLocaleDateString([], { month: 'short', day: 'numeric' });
export const fmtRange = (a: string, b: string) => {
  const x = new Date(a + 'T12:00'), y = new Date(b + 'T12:00'), mo = (d: Date) => d.toLocaleDateString([], { month: 'short' });
  if (a === b) return `${mo(x)} ${x.getDate()}`;
  return x.getMonth() === y.getMonth() && x.getFullYear() === y.getFullYear() ? `${mo(x)} ${x.getDate()}-${y.getDate()}` : `${mo(x)} ${x.getDate()} – ${mo(y)} ${y.getDate()}`;
};
export const aroundSub = (r: Around) =>
  r.st === 'out' ? 'Out of town · back ' + shortDay(r.now!.to) + (r.now!.place ? ' · ' + r.now!.place : '')
  : r.st === 'soon' ? 'In town · away ' + fmtRange(r.next!.from, r.next!.to) + (r.next!.place ? ' · ' + r.next!.place : '')
  : 'In town';

export function AroundSec({ onAway, Del }: { onAway: () => void; Del: (p: { t: Trip }) => ReactNode }) {
  const rows = aroundList(), out = rows.filter((r) => r.st === 'out').length, others = rows.filter((r) => !r.me).length;
  return (
    <View>
      <View style={s.head}>
        <Text style={s.h}>Who's around</Text>
        <Tap style={s.away} onPress={onAway} accessibilityRole="button"><Text style={s.awayT}>✈️ I'm away</Text></Tap>
      </View>
      <View style={s.sum}>
        <View style={s.pill}><Text style={s.pillT}>{rows.length - out} in town</Text></View>
        <View style={s.pill}><Text style={[s.pillT, { color: C.o2 }]}>{out} out of town</Text></View>
      </View>
      {rows.map((r, i) => {
        const t = r.now || (r.st === 'soon' ? r.next : undefined), sub = aroundSub(r);
        return (
          <View key={r.k} style={[s.row, i === rows.length - 1 && { borderBottomWidth: 0 }]} accessibilityLabel={`${r.name}, ${sub}`}>
            <View style={{ opacity: r.st === 'out' ? 0.55 : 1 }}><NameAv name={r.me ? state.myName || 'Y' : r.name} size={40} /></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.name} numberOfLines={1}>{r.name}</Text>
              <Text style={[s.sub, r.st === 'out' && { color: C.o2 }]} numberOfLines={1}>{sub}</Text>
            </View>
            <View style={[s.tag, r.st === 'out' && { backgroundColor: C.o }]}>
              <Text style={[s.tagT, r.st === 'out' && { color: '#fff' }, r.st === 'soon' && { color: C.o2 }]}>{r.st === 'out' ? '✈️ Away' : r.st === 'soon' ? 'Soon' : 'Around'}</Text>
            </View>
            {t?.mine ? Del({ t }) : null}
          </View>
        );
      })}
      {others ? null : <Text style={s.none}>Add friends to see who's in town. Trips you and friends post show here.</Text>}
    </View>
  );
}

const s = themed(() => StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  h: { fontFamily: F[800], fontSize: 18, color: C.ink },
  away: { minHeight: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center' },
  awayT: { fontFamily: F[600], fontSize: 13, color: C.o2 },
  sum: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: C.soft },
  pillT: { fontFamily: F[700], fontSize: 13, color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  name: { fontFamily: F[700], fontSize: 15, color: C.ink },
  sub: { fontFamily: F[400], fontSize: 13, color: C.mut },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: C.soft },
  tagT: { fontFamily: F[700], fontSize: 12, color: C.mut },
  none: { fontFamily: F[400], fontSize: 14, color: C.mut, paddingVertical: 4 },
}));
