import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R } from './theme';

// Calendar page (left tab), matching web's drawCal(): this month with today highlighted, and what's coming to this page.
export function Calendar() {
  const ins = useSafeAreaInsets();
  const d = new Date(), y = d.getFullYear(), m = d.getMonth(), t = d.getDate();
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const month = d.toLocaleDateString([], { month: 'long', year: 'numeric' });
  const soon: [string, string][] = [
    ['🎉', 'Post events open to Friends or Community'],
    ['✅', "RSVP Going, Maybe or Can't"],
    ['✈️', "Mark when you're away so friends can plan around it"],
    ['🔗', 'Link a Home post to an event'],
  ];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: ins.top, paddingBottom: 24 }}>
      <View style={st.head}>
        <Text style={st.h}>Calendar</Text>
        <Text style={st.month}>{month}</Text>
      </View>
      <View style={st.grid} accessibilityLabel={`${month}, today is the ${t}th. No plans yet.`} accessible>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x, i) => (
          <View key={'d' + i} style={st.cellW}>
            <Text style={st.dow}>{x}</Text>
          </View>
        ))}
        {cells.map((n, i) => (
          <View key={i} style={st.cellW}>
            {n ? (
              <View style={[st.cell, n === t && { backgroundColor: C.o }]}>
                <Text style={[st.num, n < t && { color: C.mut }, n === t && { color: '#fff', fontFamily: F[800] }]}>{n}</Text>
              </View>
            ) : null}
          </View>
        ))}
      </View>
      <View style={st.soon}>
        <Text style={st.sh}>Plans with your people</Text>
        <Text style={st.sp}>Coming next to this page:</Text>
        {soon.map(([i, txt]) => (
          <View key={txt} style={st.li}>
            <View style={st.ic}>
              <Text>{i}</Text>
            </View>
            <Text style={st.lt}>{txt}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 10 },
  h: { fontFamily: F[800], fontSize: 28, color: C.ink, letterSpacing: -0.5 },
  month: { fontFamily: F[600], fontSize: 14, color: C.mut },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 14, marginBottom: 18 },
  cellW: { width: `${100 / 7}%`, padding: 2 },
  dow: { textAlign: 'center', color: C.mut, fontFamily: F[600], fontSize: 12, paddingBottom: 4 },
  cell: { aspectRatio: 1, borderRadius: 12, backgroundColor: C.pane, alignItems: 'center', justifyContent: 'center' },
  num: { fontFamily: F[600], fontSize: 15, color: C.ink },
  soon: { marginHorizontal: 16, backgroundColor: C.pane, borderWidth: 1, borderColor: C.line, borderRadius: R, padding: 18, gap: 10 },
  sh: { fontFamily: F[800], fontSize: 18, color: C.ink },
  sp: { fontFamily: F[400], fontSize: 14, color: C.mut, marginTop: -6 },
  li: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  ic: { width: 34, height: 34, borderRadius: 11, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  lt: { flex: 1, fontFamily: F[400], fontSize: 15, color: C.ink },
});
