import { useEffect, useRef, useState } from 'react';
import { Modal, PanResponder, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R, themed } from './theme';
import { COVERS, cov, dkey, evLink, pad2, type Circle, type Cover, type Ev, type Cal, type Rsvp, type Trip } from './data';
import { Initial } from './Profile';
import { AroundSec, fmtRange } from './Around';
import { tick } from './haptics';
import { LinkCard } from './EventChip';
import { addEvent, addTrip, delEvent, delTrip, editEvent, myRsvp, postWait, saveCal, setRsvp, state, stopCal, useStore, want as fab } from './useStore';

// Calendar page (left tab), like Partiful, matching web's drawCal(): month grid with event dots and "away" days,
// tap a day to see its plans, Upcoming events, Who's around (Around.tsx), + Event and I'm away sheets, RSVP Going / Maybe / Can't.
const CIRC: Record<Circle, string> = { friends: 'Friends', community: 'Community' };
const RS: [Rsvp, string][] = [['going', 'Going'], ['maybe', 'Maybe'], ['cant', "Can't"]];
const fmtDay = (k: string) => new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
const fmtWhen = (t: number) => new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const fmtTime = (t: number) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const addDays = (k: string, n: number) => { const d = new Date(k + 'T12:00'); d.setDate(d.getDate() + n); return dkey(d.getTime()); };
const wkStart = (k: string) => addDays(k, -new Date(k + 'T12:00').getDay());
// Thumb-first Calendar (Bradley 2026-12-18 2:11pm), matching web's calDock(): Month / Week / Day views, remembered,
// moved with a bottom dock (day strip you slide through, ‹ Month · Week · Day ›, Today) or a left/right swipe.
type CalView = 'month' | 'week' | 'day';
const VIEW_KEY = 'anon.calview';
let savedView: CalView = 'month';
AsyncStorage.getItem(VIEW_KEY).then((v) => { if (v === 'week' || v === 'day' || v === 'month') savedView = v; }).catch(() => {});
const SD_W = 46, SD_GAP = 6;

export function Calendar() {
  const store = useStore();
  const ins = useSafeAreaInsets();
  const now = new Date();
  const tk = dkey(Date.now());
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [sel, setSel] = useState<string | null>(null);
  const [view, setViewS] = useState<CalView>(savedView);
  const stripRef = useRef<ScrollViewInstance>(null);
  const [stripW, setStripW] = useState(0);
  useEffect(() => { AsyncStorage.getItem(VIEW_KEY).then((v) => { if (v === 'week' || v === 'day' || v === 'month') { savedView = v; setViewS(v); } }).catch(() => {}); }, []);
  const [newOpen, setNewOpen] = useState<string | null>(null);
  const [tripOpen, setTripOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [newPre, setNewPre] = useState<{ circle?: Circle } | undefined>(undefined);
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<Ev | null>(null);
  const [note, setNote] = useState('');
  const noteT = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flash = (m: string) => {
    setNote(m);
    clearTimeout(noteT.current);
    noteT.current = setTimeout(() => setNote(''), 2200);
  };
  // A post's event chip sent us here: jump to that event's month + day and open it.
  const want = state.openEv;
  useEffect(() => {
    if (!want) return;
    state.openEv = null;
    const e = store.events.find((x) => x.id === want);
    if (!e) return flash('That event was deleted');
    const d = new Date(e.start);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
    setSel(dkey(e.start));
    setOpen(e.id);
  }, [want]);
  // The floating + menu asked for a new event.
  const wantMake = fab.make;
  useEffect(() => {
    if (wantMake !== 'event') return;
    fab.make = null;
    setNewOpen(sel && sel >= tk ? sel : tk);
  }, [wantMake]);
  // A Plans card on Home sent us here: jump to that day.
  const wantDay = state.openDay;
  useEffect(() => {
    if (!wantDay) return;
    state.openDay = null;
    const d = new Date(wantDay + 'T12:00');
    setYm({ y: d.getFullYear(), m: d.getMonth() });
    setSel(wantDay);
  }, [wantDay]);

  const { y, m } = ym;
  const onNow = y === now.getFullYear() && m === now.getMonth();
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  const label = new Date(y, m, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });
  const byDay: Record<string, Ev[]> = {};
  for (const e of store.events) (byDay[dkey(e.start)] ||= []).push(e);
  const awayOn = (k: string) => store.trips.filter((t) => t.from <= k && k <= t.to);
  // Shared calendars (same as web's busyOn/myBusy): friends' busy days as a count, yours as an outline.
  const busyOn = (k: string) => store.cals.filter((c) => !c.mine && c.busy.includes(k));
  const meCal = store.cals.find((c) => c.mine);
  const myBusy = (k: string) => !!meCal?.busy.includes(k);
  const aheadN = (c: Cal) => c.busy.filter((k) => k >= tk).length;
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const anchor = () => { if (sel) return sel; const mk = `${y}-${pad2(m + 1)}`; return tk.startsWith(mk) ? tk : mk + '-01'; };
  const pick = (k: string) => { const d = new Date(k + 'T12:00'); setSel(k); setYm({ y: d.getFullYear(), m: d.getMonth() }); };
  const shift = (d: number) => {
    tick();
    if (view === 'month') { const t = new Date(y, m + d, 1); setYm({ y: t.getFullYear(), m: t.getMonth() }); }
    else pick(addDays(anchor(), d * (view === 'week' ? 7 : 1)));
  };
  const setView = (v: CalView) => {
    if (v === view) return;
    tick();
    savedView = v; AsyncStorage.setItem(VIEW_KEY, v).catch(() => {});
    if (v !== 'month' && !sel) pick(anchor());
    setViewS(v);
  };
  const goToday = () => { tick(); setYm({ y: now.getFullYear(), m: now.getMonth() }); setSel(tk); };
  const an = anchor(), ws = wkStart(an);
  const vLabel = view === 'month' ? label : view === 'week' ? fmtRange(ws, addDays(ws, 6)) : new Date(an + 'T12:00').toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  const onToday = view === 'month' ? onNow : view === 'week' ? ws === wkStart(tk) : an === tk;
  const stripKs = view === 'month' ? Array.from({ length: days }, (_, i) => `${y}-${pad2(m + 1)}-${pad2(i + 1)}`) : Array.from({ length: 21 }, (_, i) => addDays(ws, i - 7));
  // keep the picked day (or today) in the middle of the strip
  const stripAt = view + '|' + (sel || '') + '|' + y + '-' + m;
  useEffect(() => {
    if (!stripW) return;
    let i = stripKs.indexOf(sel || '');
    if (i < 0) i = stripKs.indexOf(tk);
    if (i < 0) i = view === 'month' ? 0 : 10;
    stripRef.current?.scrollTo({ x: Math.max(0, i * (SD_W + SD_GAP) - stripW / 2 + SD_W / 2), animated: false });
  }, [stripAt, stripW]);
  // left / right swipe on the month grid, week or day moves by one month / week / day
  const shiftRef = useRef(shift);
  shiftRef.current = shift;
  const swipe = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 50) shiftRef.current(g.dx < 0 ? 1 : -1); },
  })).current;
  const up = store.events.filter((e) => dkey(e.start) >= tk).slice(0, 12);
  const ev = store.events.find((e) => e.id === open) || null;

  const EvRow = ({ e, compact }: { e: Ev; compact?: boolean }) => {
    const d = new Date(e.start), mine = myRsvp[e.id]?.k;
    return (
      <Pressable style={[st.ev, compact && { marginBottom: 0 }]} onPress={() => setOpen(e.id)} accessibilityRole="button" accessibilityLabel={`${e.title}, ${fmtWhen(e.start)}`}>
        {compact ? null : <View style={st.edate}>
          <Text style={st.emon}>{d.toLocaleDateString([], { month: 'short' }).toUpperCase()}</Text>
          <Text style={st.eday}>{d.getDate()}</Text>
        </View>}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.et} numberOfLines={1}>{cov(e)[0] + ' ' + e.title}</Text>
          <Text style={st.es} numberOfLines={2}>{fmtTime(e.start) + (e.place ? ' · ' + e.place : '') + ' · ' + CIRC[e.circle]}</Text>
        </View>
        <Text style={st.ego}>{mine ? 'You: ' + RS.find((r) => r[0] === mine)![1] : `${e.going} going`}</Text>
      </Pressable>
    );
  };
  const TripRow = ({ t }: { t: Trip }) => (
    <View style={st.trip}>
      <Text>✈️</Text>
      <View style={{ flex: 1 }}>
        <Text style={st.et2}><Text style={{ fontFamily: F[700] }}>{t.name}</Text> is away</Text>
        <Text style={st.es}>{fmtDay(t.from) + (t.to !== t.from ? ' – ' + fmtDay(t.to) : '') + (t.place ? ' · ' + t.place : '') + ' · ' + CIRC[t.circle || 'friends']}</Text>
      </View>
      {t.mine ? <TwoTap label="Delete" onDo={() => { delTrip(t.id); flash('Trip removed'); }} /> : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: ins.top, paddingBottom: 20 }}>
        <View style={st.head}>
          <Text style={st.h}>Calendar</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Pressable style={st.ghostS} onPress={() => (state.myName ? setTripOpen(true) : flash('Add your name first'))}><Text style={st.ghostT}>✈️ I'm away</Text></Pressable>
          </View>
        </View>
        <View style={st.mlab}>
          <Text style={st.month} accessibilityLiveRegion="polite">{vLabel}</Text>
          <Text style={st.mhint}>Swipe or use the bar below</Text>
        </View>
        <View {...swipe.panHandlers}>
        {view === 'month' ? (
        <View>
        <View style={st.grid}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x, i) => (
              <View key={'d' + i} style={st.cellW}><Text style={st.dow}>{x}</Text></View>
            ))}
            {cells.map((n, i) => {
              if (!n) return <View key={i} style={st.cellW} />;
              const k = `${y}-${pad2(m + 1)}-${pad2(n)}`, evs = byDay[k] || [], aw = awayOn(k).length, bz = busyOn(k).length, mb = myBusy(k), today = k === tk;
              return (
                <View key={i} style={st.cellW}>
                  <Pressable
                    onPress={() => setSel(sel === k ? null : k)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sel === k }}
                    accessibilityLabel={[fmtDay(k), today ? 'today' : '', evs.length ? `${evs.length} event${evs.length > 1 ? 's' : ''}` : '', aw ? `${aw} away` : '', bz ? `${bz} busy` : '', mb ? "you're busy" : ''].filter(Boolean).join(', ')}
                    style={[st.cell, aw > 0 && !today && st.away, mb && !today && st.mybusy, today && { backgroundColor: C.o }, sel === k && { borderColor: C.o2 }]}
                  >
                    {bz ? <Text style={[st.bz, today && { color: '#fff' }]}>{bz}</Text> : null}
                    <Text style={[st.num, k < tk && { color: C.mut }, today && { color: '#fff', fontFamily: F[800] }]}>{n}</Text>
                    <View style={st.dots}>{evs.slice(0, 3).map((e) => <View key={e.id} style={[st.dot, today && { backgroundColor: '#fff' }]} />)}</View>
                  </Pressable>
                </View>
              );
            })}
          </View>
          <View style={st.legend} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View style={st.lg}><View style={st.dot} /><Text style={st.lgT}>Event</Text></View>
            <View style={st.lg}><View style={[st.lgBox, { backgroundColor: C.soft, borderWidth: 1, borderColor: C.line }]} /><Text style={st.lgT}>Someone away</Text></View>
            <View style={st.lg}><Text style={[st.lgT, { fontFamily: F[800], fontSize: 10 }]}>2</Text><Text style={st.lgT}>Friends busy</Text></View>
            <View style={st.lg}><View style={[st.lgBox, { borderWidth: 2, borderColor: C.line }]} /><Text style={st.lgT}>You're busy</Text></View>
          </View>
        </View>
        ) : view === 'week' ? (
          <View style={st.wk}>
            {Array.from({ length: 7 }, (_, i) => addDays(ws, i)).map((k) => {
              const d = new Date(k + 'T12:00'), evs = byDay[k] || [], aw = awayOn(k), bz = busyOn(k).length, mb = myBusy(k), today = k === tk;
              return (
                <View key={k} style={[st.wday, sel === k && { borderColor: C.o2 }, k < tk && { opacity: 0.7 }]}>
                  <Pressable style={[st.wdh, today && { backgroundColor: C.o }]} onPress={() => { setSel(k); setView('day'); }} accessibilityRole="button" accessibilityLabel={'Open ' + fmtDay(k)}>
                    <Text style={[st.wdhS, today && { color: '#fff' }]}>{d.toLocaleDateString([], { weekday: 'short' })}</Text>
                    <Text style={[st.wdhB, today && { color: '#fff' }]}>{d.getDate()}</Text>
                  </Pressable>
                  <View style={st.wdb}>
                    {evs.map((e) => <EvRow key={e.id} e={e} compact />)}
                    {aw.length ? <Text style={st.es}>✈️ {aw.map((t) => t.name).join(', ')} away</Text> : null}
                    {bz || mb ? <Text style={st.es}>🗓️ {[bz ? bz + ' busy' : '', mb ? "you're busy" : ''].filter(Boolean).join(' · ')}</Text> : null}
                    {!evs.length && !aw.length && !bz && !mb ? (
                      <View style={st.wfree}>
                        <Text style={st.es}>{k < tk ? 'Nothing planned' : 'Free'}</Text>
                        {k >= tk ? <Pressable style={st.add} onPress={() => setNewOpen(k)} accessibilityLabel={'Add an event on ' + fmtDay(k)}><Text style={st.addT}>+ Add</Text></Pressable> : null}
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View>
            <View style={st.dvh}>
              <View style={[st.dvn, an === tk && { backgroundColor: C.o }]}><Text style={[st.dvnT, an === tk && { color: '#fff' }]}>{new Date(an + 'T12:00').getDate()}</Text></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={st.dvt}>{new Date(an + 'T12:00').toLocaleDateString([], { weekday: 'long' })}</Text>
                <Text style={st.es}>{new Date(an + 'T12:00').toLocaleDateString([], { month: 'long', year: 'numeric' }) + (an === tk ? ' · Today' : '')}</Text>
              </View>
              {an >= tk ? <Pressable style={st.priS} onPress={() => setNewOpen(an)}><Text style={st.priT}>+ Add</Text></Pressable> : null}
            </View>
            <View style={st.sec}>
            {(byDay[an] || []).length ? byDay[an].map((e) => <EvRow key={e.id} e={e} />) : <Text style={st.none}>No events this day.</Text>}
            {awayOn(an).map((t) => <TripRow key={t.id} t={t} />)}
            {busyOn(an).length ? (
              <View style={st.trip}>
                <Text>🗓️</Text>
                <Text style={[st.et2, { flex: 1 }]}><Text style={{ fontFamily: F[700] }}>{busyOn(an).map((c) => c.name).join(', ')}</Text>{busyOn(an).length > 1 ? ' are busy' : ' is busy'}</Text>
              </View>
            ) : null}
            {myBusy(an) ? <Text style={st.none}>You marked this day busy.</Text> : null}
            </View>
          </View>
        )}
        </View>
        {sel && view === 'month' ? (
          <View style={st.sec}>
            <View style={st.secH}>
              <Text style={st.sh}>{fmtDay(sel)}</Text>
              {sel >= tk ? <Pressable style={st.add} onPress={() => setNewOpen(sel)}><Text style={st.addT}>+ Add</Text></Pressable> : null}
            </View>
            {(byDay[sel] || []).length ? byDay[sel].map((e) => <EvRow key={e.id} e={e} />) : <Text style={st.none}>No events this day.</Text>}
            {awayOn(sel).map((t) => <TripRow key={t.id} t={t} />)}
            {busyOn(sel).length ? (
              <View style={st.trip}>
                <Text>🗓️</Text>
                <Text style={[st.et2, { flex: 1 }]}><Text style={{ fontFamily: F[700] }}>{busyOn(sel).map((c) => c.name).join(', ')}</Text>{busyOn(sel).length > 1 ? ' are busy' : ' is busy'}</Text>
              </View>
            ) : null}
            {myBusy(sel) ? <Text style={st.none}>You marked this day busy.</Text> : null}
          </View>
        ) : null}
        {view === 'week' ? null : <View style={st.sec}>
          <Text style={[st.sh, { marginBottom: 8 }]}>Upcoming</Text>
          {up.length ? up.map((e) => <EvRow key={e.id} e={e} />) : (
            <View style={st.empty}>
              <Text style={{ fontSize: 28 }}>🎉</Text>
              <Text style={st.sh}>Nothing planned yet</Text>
              <Text style={[st.none, { textAlign: 'center' }]}>Make an event for Friends or Community. People RSVP Going, Maybe or Can't.</Text>
              <Pressable style={st.priS} onPress={() => setNewOpen(tk)}><Text style={st.priT}>Make an event</Text></Pressable>
            </View>
          )}
        </View>}
        <View style={st.sec}>
          <AroundSec onAway={() => (state.myName ? setTripOpen(true) : flash('Add your name first'))} Del={({ t }) => <TwoTap key="del" label="Delete" onDo={() => { delTrip(t.id); flash('Trip removed'); }} />} />
        </View>
        <View style={st.sec}>
          <View style={st.secH}>
            <Text style={st.sh}>Shared calendars</Text>
            <Pressable style={st.add} onPress={() => (state.myName ? setShareOpen(true) : flash('Add your name first'))}><Text style={st.addT}>{meCal ? 'Edit mine' : 'Share mine'}</Text></Pressable>
          </View>
          <Pressable style={[st.ghost, { marginBottom: 10 }]} onPress={() => setFindOpen(true)} accessibilityRole="button"><Text style={st.ghostT}>🔎 Find a day</Text></Pressable>
          {meCal ? (
            <View style={[st.trip, { borderStyle: 'solid', borderColor: C.o }]}>
              <Text>🗓️</Text>
              <View style={{ flex: 1 }}>
                <Text style={st.et2}><Text style={{ fontFamily: F[700] }}>You</Text> share with {CIRC[meCal.circle]}</Text>
                <Text style={st.es}>{aheadN(meCal)} busy day{aheadN(meCal) === 1 ? '' : 's'} ahead · friends see "Busy" only</Text>
              </View>
            </View>
          ) : null}
          {store.cals.filter((c) => !c.mine).length ? store.cals.filter((c) => !c.mine).map((c) => (
            <View key={c.id} style={st.trip}>
              <Text>🗓️</Text>
              <View style={{ flex: 1 }}>
                <Text style={st.et2}><Text style={{ fontFamily: F[700] }}>{c.name}</Text> · {CIRC[c.circle]}</Text>
                <Text style={st.es}>{aheadN(c) ? `${aheadN(c)} busy day${aheadN(c) > 1 ? 's' : ''} ahead` : 'Free on every day shared'}</Text>
              </View>
            </View>
          )) : <Text style={st.none}>No one is sharing yet. Share yours so friends can plan around each other.</Text>}
        </View>
      </ScrollView>
      <View style={st.dock}>
        <View style={st.srow}>
          <Pressable style={[st.tdy, onToday && { opacity: 0.45 }]} onPress={goToday} accessibilityRole="button" accessibilityLabel="Go to today" accessibilityState={{ disabled: onToday }}>
            <Text style={st.tdyI}>◎</Text>
            <Text style={st.tdyT}>Today</Text>
          </Pressable>
          <ScrollView ref={stripRef} horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: SD_GAP, paddingVertical: 2 }} onLayout={(e) => setStripW(e.nativeEvent.layout.width)} snapToInterval={SD_W + SD_GAP} decelerationRate="fast" accessibilityLabel="Days, slide to see more">
            {stripKs.map((k) => {
              const d = new Date(k + 'T12:00'), n = (byDay[k] || []).length, today = k === tk, on = k === sel;
              return (
                <Pressable key={k} onPress={() => { tick(); if (view === 'month' && sel === k) setSel(null); else pick(k); }} accessibilityRole="button" accessibilityState={{ selected: on }}
                  accessibilityLabel={fmtDay(k) + (n ? `, ${n} event${n > 1 ? 's' : ''}` : '')}
                  style={({ pressed }) => [st.sd, awayOn(k).length > 0 && !today && st.away, today && { backgroundColor: C.o }, on && { borderColor: C.o2, transform: [{ translateY: -2 }] }, pressed && { transform: [{ scale: 0.94 }] }]}>
                  <Text style={[st.sdS, today && { color: '#fff' }]}>{d.toLocaleDateString([], { weekday: 'short' }).slice(0, 3)}</Text>
                  <Text style={[st.sdB, k < tk && { color: C.mut }, today && { color: '#fff' }]}>{d.getDate()}</Text>
                  <View style={st.dots}>{Array.from({ length: Math.min(n, 3) }, (_, i) => <View key={i} style={[st.dot, today && { backgroundColor: '#fff' }]} />)}</View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
        <View style={st.crow}>
          <Pressable style={({ pressed }) => [st.nav, pressed && { transform: [{ scale: 0.92 }] }]} onPress={() => shift(-1)} accessibilityLabel={'Previous ' + view}><Text style={st.navT}>‹</Text></Pressable>
          <View style={st.seg} accessibilityRole="radiogroup" accessibilityLabel="Calendar view">
            {(['month', 'week', 'day'] as CalView[]).map((v) => (
              <Pressable key={v} style={[st.segB, view === v && st.segOn]} onPress={() => setView(v)} accessibilityRole="radio" accessibilityState={{ checked: view === v }}>
                <Text style={[st.segT, view === v && { color: '#fff' }]}>{v === 'month' ? 'Month' : v === 'week' ? 'Week' : 'Day'}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable style={({ pressed }) => [st.nav, pressed && { transform: [{ scale: 0.92 }] }]} onPress={() => shift(1)} accessibilityLabel={'Next ' + view}><Text style={st.navT}>›</Text></Pressable>
        </View>
      </View>
      {note ? <View style={st.toast} pointerEvents="none"><Text style={st.toastT}>{note}</Text></View> : null}
      <NewEvent day={newOpen} pre={newPre} onClose={() => { setNewOpen(null); setNewPre(undefined); }} onDone={(start, msg) => { setNewPre(undefined); const d = new Date(start); setYm({ y: d.getFullYear(), m: d.getMonth() }); setSel(dkey(start)); setNewOpen(null); flash(msg); }} flash={flash} />
      <TripSheet open={tripOpen} start={sel && sel >= tk ? sel : tk} onClose={() => setTripOpen(false)} onDone={(c) => { setTripOpen(false); flash(`${CIRC[c]} will see you're away, on Calendar and Home`); }} />
      <EvSheet e={ev} onClose={() => setOpen(null)} flash={flash} onEdit={(e) => { setOpen(null); setEditing(e); }} />
      <NewEvent day={null} edit={editing} onClose={() => { const id = editing?.id; setEditing(null); if (id) setOpen(id); }} onDone={(start, msg) => { const id = editing?.id; setEditing(null); const d = new Date(start); setYm({ y: d.getFullYear(), m: d.getMonth() }); setSel(dkey(start)); if (id) setOpen(id); flash(msg); }} flash={flash} />
      <FindSheet open={findOpen} start={sel && sel >= tk ? sel : tk} onClose={() => setFindOpen(false)} onShare={() => { setFindOpen(false); if (state.myName) setShareOpen(true); else flash('Add your name first'); }}
        onPick={(k, c) => { setFindOpen(false); setNewPre({ circle: c }); setNewOpen(k); }} />
      <ShareSheet open={shareOpen} me={meCal || null} onClose={() => setShareOpen(false)} onDone={(m) => { setShareOpen(false); flash(m); }} />
    </View>
  );
}

// Find a day (same as web's findSheet): who in a circle is free each day. People = calendars shared with that circle
// plus anyone with a trip in the range (trips are public). Only names + Busy/away, never what the plan is.
export function freeDays(cals: Cal[], trips: Trip[], circ: Circle, from: string, n: number) {
  const days = Array.from({ length: n }, (_, i) => addDays(from, i)), last = days[n - 1];
  const ppl = new Map<string, Cal | null>();
  for (const c of cals) if (c.circle === circ && c.name) ppl.set(c.mine ? 'You' : c.name, c);
  for (const t of trips) if (t.to >= from && t.from <= last && t.name) { const nm = t.mine ? 'You' : t.name; if (!ppl.has(nm)) ppl.set(nm, null); }
  const rows = days.map((k) => {
    const busy: string[] = [], away: string[] = [];
    for (const [nm, c] of ppl) {
      if (trips.some((t) => (t.mine ? 'You' : t.name) === nm && t.from <= k && k <= t.to)) away.push(nm);
      else if (c?.busy.includes(k)) busy.push(nm);
    }
    return { k, busy, away, free: ppl.size - busy.length - away.length };
  });
  return { m: ppl.size, rows: rows.sort((a, b) => b.free - a.free || (a.k < b.k ? -1 : 1)) };
}

function FindSheet({ open, start, onClose, onShare, onPick }: { open: boolean; start: string; onClose: () => void; onShare: () => void; onPick: (k: string, c: Circle) => void }) {
  const store = useStore();
  const tk = dkey(Date.now());
  const [circ, setCirc] = useState<Circle>(state.aud);
  const [from, setFrom] = useState(start);
  const [weeks, setWeeks] = useState(2);
  const [was, setWas] = useState(open);
  if (open !== was) { setWas(open); if (open) { setCirc(state.aud); setFrom(start); setWeeks(2); } }
  const { m, rows } = freeDays(store.cals, store.trips, circ, from, weeks * 7);
  const top = rows[0]?.free || 0;
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.sheet} onPress={onClose}>
        <Pressable style={[st.box, { maxHeight: '92%' }]} onPress={() => {}}>
          <Text style={st.bh}>🔎 Find a day</Text>
          <Text style={st.bp}>See which days most of a circle is free, from shared calendars and trips. Tap a day to start an event.</Text>
          <Text style={st.flab}>Circle</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {(['friends', 'community'] as Circle[]).map((c) => (
              <Pressable key={c} style={[st.chip, circ === c && { backgroundColor: C.o }]} onPress={() => setCirc(c)} accessibilityRole="radio" accessibilityState={{ checked: circ === c }}>
                <Text style={[st.chipT, circ === c && { color: '#fff' }]}>{CIRC[c]}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row' }}>
            <Stepper label="Starting" value={fmtDay(from)} onPrev={() => from > tk && setFrom(addDays(from, -1))} onNext={() => setFrom(addDays(from, 1))} />
          </View>
          <Text style={st.flab}>For</Text>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            {[1, 2, 3, 4].map((w) => (
              <Pressable key={w} style={[st.chip, weeks === w && { backgroundColor: C.o }]} onPress={() => setWeeks(w)} accessibilityRole="radio" accessibilityState={{ checked: weeks === w }}>
                <Text style={[st.chipT, weeks === w && { color: '#fff' }]}>{w + (w > 1 ? ' wks' : ' wk')}</Text>
              </Pressable>
            ))}
          </View>
          {!m ? (
            <View style={{ marginTop: 12, gap: 8 }}>
              <Text style={[st.none, { textAlign: 'center' }]}>No one shares a calendar with {CIRC[circ]} yet. Share yours and ask friends to share theirs.</Text>
              <Pressable style={st.pri} onPress={onShare}><Text style={st.priT}>Share mine</Text></Pressable>
            </View>
          ) : (
            <>
              <Text style={st.hint} accessibilityLiveRegion="polite">{m} {m > 1 ? 'people' : 'person'} in {CIRC[circ]} · best days first</Text>
              <ScrollView style={{ marginTop: 10, flexGrow: 0, flexShrink: 1 }}>
                {rows.map((r) => {
                  const out = [...r.away.map((n) => n + ' (away)'), ...r.busy];
                  return (
                    <Pressable key={r.k} onPress={() => onPick(r.k, circ)} accessibilityRole="button" accessibilityLabel={`${fmtDay(r.k)}, ${r.free} of ${m} free. Start an event`}
                      style={[st.fday, r.free === top && top > 0 && { borderColor: C.o }]}>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={st.et2}><Text style={{ fontFamily: F[700] }}>{fmtDay(r.k)}</Text></Text>
                        <Text style={st.es} numberOfLines={1}>{out.length ? 'Not free: ' + out.join(', ') : 'Everyone is free'}</Text>
                        <View style={st.fbar}><View style={[st.fbarI, { width: `${Math.round((r.free / m) * 100)}%` }]} /></View>
                      </View>
                      <Text style={st.fn}>{r.free} of {m}{'\n'}free</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Share my calendar (same as web's shareSheet): pick a circle, tap busy days on a small month grid.
function ShareSheet({ open, me, onClose, onDone }: { open: boolean; me: Cal | null; onClose: () => void; onDone: (m: string) => void }) {
  const tk = dkey(Date.now());
  const n0 = new Date();
  const [circ, setCirc] = useState<Circle>(me?.circle || state.aud);
  const [busy, setBusy] = useState<string[]>([]);
  const [mm, setMm] = useState({ y: n0.getFullYear(), m: n0.getMonth() });
  const [sure, setSure] = useState(false);
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    if (open) { setCirc(me?.circle || state.aud); setBusy((me?.busy || []).filter((k) => k >= tk)); setMm({ y: n0.getFullYear(), m: n0.getMonth() }); setSure(false); }
  }
  const { y, m } = mm;
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const nav = (d: number) => {
    const t = new Date(y, m + d, 1);
    if (d < 0 && (t.getFullYear() < n0.getFullYear() || (t.getFullYear() === n0.getFullYear() && t.getMonth() < n0.getMonth()))) return;
    setMm({ y: t.getFullYear(), m: t.getMonth() });
  };
  const toggle = (k: string) => setBusy((b) => (b.includes(k) ? b.filter((x) => x !== k) : [...b, k]));
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.sheet} onPress={onClose}>
        <Pressable style={st.box} onPress={() => {}}>
          <Text style={st.bh}>Share my calendar</Text>
          <Text style={st.bp}>Friends see "Busy" on the days you mark, never what you're doing. Trips you post show as away.</Text>
          <Text style={st.flab}>Share with</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {(['friends', 'community'] as Circle[]).map((c) => (
              <Pressable key={c} style={[st.chip, circ === c && { backgroundColor: C.o }]} onPress={() => setCirc(c)} accessibilityRole="radio" accessibilityState={{ checked: circ === c }}>
                <Text style={[st.chipT, circ === c && { color: '#fff' }]}>{CIRC[c]}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={st.flab}>Busy days</Text>
          <View style={st.mnavS}>
            <Pressable style={st.navS} onPress={() => nav(-1)} accessibilityLabel="Previous month"><Text style={st.navT}>‹</Text></Pressable>
            <Text style={[st.month, { fontSize: 14 }]}>{new Date(y, m, 1).toLocaleDateString([], { month: 'long', year: 'numeric' })}</Text>
            <Pressable style={st.navS} onPress={() => nav(1)} accessibilityLabel="Next month"><Text style={st.navT}>›</Text></Pressable>
          </View>
          <View style={st.mini}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x, i) => <View key={'d' + i} style={st.miniW}><Text style={[st.dow, { fontSize: 11 }]}>{x}</Text></View>)}
            {cells.map((n, i) => {
              if (!n) return <View key={i} style={st.miniW} />;
              const k = `${y}-${pad2(m + 1)}-${pad2(n)}`, on = busy.includes(k), past = k < tk;
              return (
                <View key={i} style={st.miniW}>
                  <Pressable disabled={past} onPress={() => toggle(k)} accessibilityRole="button" accessibilityState={{ selected: on, disabled: past }} accessibilityLabel={fmtDay(k) + (on ? ', busy' : '')}
                    style={[st.miniC, on && { backgroundColor: C.o }, past && { opacity: 0.35 }]}>
                    <Text style={[st.chipT, { fontSize: 13 }, on && { color: '#fff' }]}>{n}</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
          <Text style={st.hint}>{busy.length ? `${busy.length} busy day${busy.length > 1 ? 's' : ''} marked` : "Tap the days you're busy."}</Text>
          <View style={st.fbtns}>
            {me ? (
              <Pressable style={[st.ghost, { flex: 1 }]} onPress={() => { if (!sure) return setSure(true); stopCal(); onDone('Stopped sharing your calendar'); }}>
                <Text style={[st.ghostT, sure && { color: C.o2 }]}>{sure ? 'Tap again' : 'Stop sharing'}</Text>
              </Pressable>
            ) : (
              <Pressable style={[st.ghost, { flex: 1 }]} onPress={onClose}><Text style={st.ghostT}>Cancel</Text></Pressable>
            )}
            <Pressable style={[st.pri, { flex: 1 }]} onPress={() => { saveCal(circ, busy); onDone('Calendar shared with ' + CIRC[circ]); }}><Text style={st.priT}>{me ? 'Save' : 'Share'}</Text></Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// Cover banner: the event's gradient + big emoji (web's .ecover).
export function CoverArt({ cover, h = 120, pill, flat }: { cover?: Cover; h?: number; pill?: string; flat?: boolean }) {
  const [em, , a, b] = cov({ cover });
  return (
    <View style={[st.cover, { height: h }, flat && { borderRadius: 0, marginBottom: 0 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 10 10">
        <Defs>
          <LinearGradient id={'cv' + (cover || 'party')} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </LinearGradient>
        </Defs>
        <Rect width="10" height="10" fill={`url(#cv${cover || 'party'})`} />
      </Svg>
      <Text style={{ fontSize: h > 90 ? 58 : 38 }}>{em}</Text>
      {pill ? <View style={st.cpill}><Text style={st.cpillT}>{pill}</Text></View> : null}
    </View>
  );
}

function TwoTap({ label, sureLabel = 'Tap again', onDo }: { label: string; sureLabel?: string; onDo: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <Pressable onPress={() => { if (sure) return onDo(); setSure(true); setTimeout(() => setSure(false), 3000); }} hitSlop={8}>
      <Text style={[st.del, sure && { color: C.o2 }]}>{sure ? sureLabel : label}</Text>
    </Pressable>
  );
}

function Stepper({ label, value, onPrev, onNext }: { label: string; value: string; onPrev: () => void; onNext: () => void }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={st.flab}>{label}</Text>
      <View style={st.step}>
        <Pressable onPress={onPrev} hitSlop={6} accessibilityLabel={`Earlier ${label}`}><Text style={st.stepB}>‹</Text></Pressable>
        <Text style={st.stepV} numberOfLines={1}>{value}</Text>
        <Pressable onPress={onNext} hitSlop={6} accessibilityLabel={`Later ${label}`}><Text style={st.stepB}>›</Text></Pressable>
      </View>
    </View>
  );
}

export function NewEvent({ day, pre, edit, onClose, onDone, flash }: { day: string | null; pre?: { title?: string; place?: string; circle?: Circle }; edit?: Ev | null; onClose: () => void; onDone: (start: number, msg: string) => void; flash: (m: string) => void }) {
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState('');
  const [date, setDate] = useState(day || dkey(Date.now()));
  const [mins, setMins] = useState(19 * 60);
  const [circ, setCirc] = useState<Circle>(state.aud);
  const [cover, setCover] = useState<Cover>('party');
  // Opens for a new event (day) or to edit one of yours (edit): edit prefills everything and keeps how it was hosted.
  const key = edit ? 'e:' + edit.id : day;
  const [last, setLast] = useState<string | null>(key);
  if (key !== last) {
    setLast(key);
    if (edit) { const d = new Date(edit.start); setDate(dkey(edit.start)); setTitle(edit.title); setPlace(edit.place); setMins(d.getHours() * 60 + d.getMinutes()); setCirc(edit.circle); setCover(edit.cover || 'party'); }
    else if (day) { setDate(day); setTitle(pre?.title || ''); setPlace(pre?.place || ''); setMins(19 * 60); setCirc(pre?.circle || state.aud); setCover('party'); }
  }
  const tk = dkey(Date.now());
  const start = new Date(`${date}T${pad2(Math.floor(mins / 60))}:${pad2(mins % 60)}`).getTime();
  const go = (mode: 'anon' | 'named') => {
    const t = title.trim();
    if (!t) return flash('Give the event a name');
    if (start < Date.now() - 6e4) return flash("Pick a time that hasn't passed");
    if (edit) { editEvent(edit.id, { title: t, start, place: place.trim(), circle: circ, cover }); return onDone(start, 'Event updated'); }
    if (mode === 'named' && !state.myName) return flash('Add your name first');
    const wait = postWait();
    if (wait) return flash(`Easy there. Try again in ${wait}s.`);
    const alias = addEvent(mode, t, start, place.trim(), circ, cover);
    onDone(start, alias ? `Event posted as ${alias}` : 'Event posted to ' + CIRC[circ]);
  };
  return (
    <Modal visible={!!day || !!edit} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.sheet} onPress={onClose}>
        <Pressable style={st.box} onPress={() => {}}>
          <CoverArt cover={cover} h={72} />
          <Text style={st.bh}>{edit ? 'Edit event' : 'New event'}</Text>
          <Text style={st.flab}>Cover</Text>
          <View style={st.covs} accessibilityRole="radiogroup">
            {(Object.keys(COVERS) as Cover[]).map((k) => (
              <Pressable key={k} onPress={() => setCover(k)} accessibilityRole="radio" accessibilityLabel={COVERS[k][1]} accessibilityState={{ checked: cover === k }} style={[st.cov, { backgroundColor: COVERS[k][2] }, cover === k && st.covOn]}>
                <Text style={{ fontSize: 22 }}>{COVERS[k][0]}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={st.flab}>What</Text>
          <TextInput style={st.in} value={title} onChangeText={setTitle} maxLength={60} placeholder="Taco night, ski day, birthday…" placeholderTextColor={C.mut} autoFocus />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Stepper label="Date" value={fmtDay(date)} onPrev={() => date > tk && setDate(addDays(date, -1))} onNext={() => setDate(addDays(date, 1))} />
            <Stepper label="Time" value={fmtTime(start)} onPrev={() => setMins((mins + 1410) % 1440)} onNext={() => setMins((mins + 30) % 1440)} />
          </View>
          <Text style={st.flab}>Where</Text>
          <TextInput style={st.in} value={place} onChangeText={setPlace} maxLength={60} placeholder="Where (optional)" placeholderTextColor={C.mut} />
          <Text style={st.flab}>Open to</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {(['friends', 'community'] as Circle[]).map((c) => (
              <Pressable key={c} style={[st.chip, circ === c && { backgroundColor: C.o }]} onPress={() => setCirc(c)} accessibilityRole="radio" accessibilityState={{ checked: circ === c }}>
                <Text style={[st.chipT, circ === c && { color: '#fff' }]}>{CIRC[c]}</Text>
              </Pressable>
            ))}
          </View>
          {edit ? (
            <View style={st.fbtns}>
              <Pressable style={[st.ghost, { flex: 1 }]} onPress={onClose}><Text style={st.ghostT}>Cancel</Text></Pressable>
              <Pressable style={[st.pri, { flex: 1 }]} onPress={() => go(edit.mode)}><Text style={st.priT}>Save changes</Text></Pressable>
            </View>
          ) : (
            <View style={st.fbtns}>
              <Pressable style={[st.ghost, { flex: 1 }]} onPress={() => go('anon')}><Text style={st.ghostT}>Host as Anon</Text></Pressable>
              <Pressable style={[st.pri, { flex: 1 }]} onPress={() => go('named')}><Text style={st.priT}>Host as me</Text></Pressable>
            </View>
          )}
          <Text style={st.hint}>{edit ? (edit.mode === 'anon' ? `Still hosted as ${edit.alias}. Guests keep their RSVPs.` : 'Still hosted by you. Guests keep their RSVPs.') : 'Hosting as Anon shows a secret name, never yours.'}</Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function TripSheet({ open, start, onClose, onDone }: { open: boolean; start: string; onClose: () => void; onDone: (c: Circle) => void }) {
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(start);
  const [place, setPlace] = useState('');
  const [circ, setCirc] = useState<Circle>(state.aud);
  const [was, setWas] = useState(open);
  if (open !== was) { setWas(open); if (open) { setFrom(start); setTo(start); setPlace(''); setCirc(state.aud); } }
  const tk = dkey(Date.now());
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.sheet} onPress={onClose}>
        <Pressable style={st.box} onPress={() => {}}>
          <Text style={st.bh}>I'm away</Text>
          <Text style={st.bp}>Friends see "{state.myName} is away" on those days so they can plan around it.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Stepper label="From" value={fmtDay(from)} onPrev={() => from > tk && setFrom(addDays(from, -1))} onNext={() => { const f = addDays(from, 1); setFrom(f); if (to < f) setTo(f); }} />
            <Stepper label="Back" value={fmtDay(to)} onPrev={() => to > from && setTo(addDays(to, -1))} onNext={() => setTo(addDays(to, 1))} />
          </View>
          <Text style={st.flab}>Where</Text>
          <TextInput style={st.in} value={place} onChangeText={setPlace} maxLength={40} placeholder="Where to? (optional)" placeholderTextColor={C.mut} />
          <Text style={st.flab}>Show to</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {(['friends', 'community'] as Circle[]).map((c) => (
              <Pressable key={c} style={[st.chip, circ === c && { backgroundColor: C.o }]} onPress={() => setCirc(c)} accessibilityRole="radio" accessibilityState={{ checked: circ === c }}>
                <Text style={[st.chipT, circ === c && { color: '#fff' }]}>{CIRC[c]}</Text>
              </Pressable>
            ))}
          </View>
          <View style={st.fbtns}>
            <Pressable style={[st.ghost, { flex: 1 }]} onPress={onClose}><Text style={st.ghostT}>Cancel</Text></Pressable>
            <Pressable style={[st.pri, { flex: 1 }]} onPress={() => { addTrip(from, to, place.trim(), circ); onDone(circ); }}><Text style={st.priT}>Save</Text></Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function EvSheet({ e, onClose, flash, onEdit }: { e: Ev | null; onClose: () => void; flash: (m: string) => void; onEdit: (e: Ev) => void }) {
  const mine = e ? myRsvp[e.id] : undefined;
  const [named, setNamed] = useState(!!mine?.named);
  const [id, setId] = useState(e?.id);
  if (e?.id !== id) { setId(e?.id); setNamed(!!(e && myRsvp[e.id]?.named)); }
  if (!e) return null;
  const anon = e.mode === 'anon', past = e.start < Date.now() - 36e5;
  // Guest list: named RSVPs (people who chose "Show my name") get a face + name; the rest is one "+N anon" row. Never who.
  const guests = RS.flatMap(([k, l]) => e.names[k].map((n) => ({ n, l })));
  const total = e.going + e.maybe + e.cant, anonN = Math.max(0, total - guests.length);
  const share = async () => {
    try { await Share.share({ title: `${cov(e)[0]} ${e.title}`, message: `${cov(e)[0]} ${e.title} · ${fmtWhen(e.start)}${e.place ? ' · ' + e.place : ''}\n${evLink(e.id)}`, url: evLink(e.id) }); } catch { flash('Could not open the share sheet'); }
  };
  const pick = (k: Rsvp) => {
    if (mine?.k === k) return setRsvp(e.id, null);
    setRsvp(e.id, { k, named });
    flash(k === 'going' ? "You're going 🎉" : k === 'maybe' ? 'Marked maybe' : "Marked can't make it");
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.sheet} onPress={onClose}>
        <Pressable style={[st.box, { maxHeight: '92%' }]} onPress={() => {}}>
          <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
          <CoverArt cover={e.cover} pill={CIRC[e.circle]} />
          <Text style={[st.bh, { textAlign: 'left' }]}>{e.title}</Text>
          {past ? <Text style={st.ended}>This event has ended. RSVPs are closed.</Text> : null}
          <Text style={st.edl}>🕒  {fmtWhen(e.start)}{e.edited ? <Text style={st.gs}> · edited</Text> : null}</Text>
          {e.place ? <Text style={st.edl}>📍  {e.place}</Text> : null}
          <Text style={st.edl}>👥  Open to {CIRC[e.circle]}</Text>
          <Text style={st.edl}>🙋  Hosted by <Text style={{ fontFamily: F[700] }}>{anon ? e.alias : e.name}</Text>{anon ? <Text style={st.badge}>  Anon</Text> : null}</Text>
          <View style={st.rsvp}>
            {RS.map(([k, l]) => {
              const on = mine?.k === k;
              return (
                <Pressable key={k} disabled={past} style={[st.rb, on && { backgroundColor: C.o }, past && { opacity: 0.5 }]} onPress={() => pick(k)} accessibilityRole="button" accessibilityState={{ selected: on, disabled: past }} accessibilityLabel={`${l}. ${e[k]}`}>
                  <Text style={[st.rbT, on && { color: '#fff' }]}>{l}</Text>
                  <Text style={[st.rbN, on && { color: '#fff' }]}>{e[k]}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={st.ck}>
            <Switch value={named} onValueChange={(v) => { setNamed(v); if (mine) setRsvp(e.id, { k: mine.k, named: v }); }} trackColor={{ true: C.o, false: C.line }} thumbColor="#fff" />
            <Text style={st.ckT}>Show my name on my RSVP</Text>
          </View>
          <Text style={st.gh}>Guests <Text style={st.ghs}>{`${e.going} going · ${e.maybe} maybe · ${e.cant} can't`}</Text></Text>
          {total ? (
            <View style={{ gap: 6 }}>
              {guests.map((g, i) => (
                <View key={g.n + i} style={st.guest}>
                  <Initial name={g.n} size={32} />
                  <View><Text style={st.gn}>{g.n}</Text><Text style={st.gs}>{g.l}</Text></View>
                </View>
              ))}
              {anonN ? (
                <View style={st.guest}>
                  <View style={st.ganon}><Text style={st.ganonT}>?</Text></View>
                  <View><Text style={st.gn}>+{anonN} anon</Text><Text style={st.gs}>Nobody sees who</Text></View>
                </View>
              ) : null}
            </View>
          ) : <Text style={st.names}>No RSVPs yet. Anon RSVPs only add to the count.</Text>}
          <View style={st.eshare}>
            <Text style={st.elink} numberOfLines={1} selectable>{evLink(e.id)}</Text>
            <Pressable style={st.outS} onPress={share} accessibilityRole="button" accessibilityLabel="Share event link"><Text style={st.outT}>🔗 Share link</Text></Pressable>
          </View>
          <Text style={[st.gh, { marginBottom: 0 }]}>Link preview</Text>
          <Text style={st.gs}>What friends see when you paste the link in a chat or post.</Text>
          <LinkCard id={e.id} still />
          {e.mine ? (
            <View style={st.eown}>
              {past ? <View /> : <Pressable style={st.outS} onPress={() => onEdit(e)} accessibilityRole="button"><Text style={st.outT}>✏️ Edit event</Text></Pressable>}
              <TwoTap label="Delete event" sureLabel="Tap again to delete" onDo={() => { delEvent(e.id); onClose(); flash('Event deleted'); }} />
            </View>
          ) : null}
          <Pressable style={[st.ghost, { marginTop: 12, alignItems: 'center' }]} onPress={onClose}><Text style={st.ghostT}>Done</Text></Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const st = themed(() => StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 10, gap: 8 },
  h: { fontFamily: F[800], fontSize: 28, color: C.ink, letterSpacing: -0.5 },
  mnav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 6 },
  nav: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  navT: { fontSize: 22, color: C.ink, fontFamily: F[600], marginTop: -2 },
  month: { fontFamily: F[700], fontSize: 17, color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 14, marginBottom: 4 },
  cellW: { width: `${100 / 7}%`, padding: 2 },
  dow: { textAlign: 'center', color: C.mut, fontFamily: F[600], fontSize: 12, paddingBottom: 4 },
  cell: { aspectRatio: 1, borderRadius: 12, backgroundColor: C.pane, alignItems: 'center', justifyContent: 'center', gap: 3, borderWidth: 2, borderColor: 'transparent' },
  away: { backgroundColor: C.soft },
  mybusy: { borderColor: C.line },
  bz: { position: 'absolute', top: 3, right: 5, fontFamily: F[800], fontSize: 10, color: C.mut },
  mnavS: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  navS: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  mini: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  miniW: { width: `${100 / 7}%`, padding: 1.5 },
  miniC: { height: 34, borderRadius: 10, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  num: { fontFamily: F[600], fontSize: 15, color: C.ink },
  dots: { flexDirection: 'row', gap: 3, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.o2 },
  sec: { paddingHorizontal: 16, marginTop: 16 },
  secH: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  sh: { fontFamily: F[800], fontSize: 18, color: C.ink },
  add: { minHeight: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center' },
  addT: { fontFamily: F[600], fontSize: 13, color: C.o2 },
  none: { fontFamily: F[400], fontSize: 14, color: C.mut, paddingVertical: 4 },
  empty: { alignItems: 'center', gap: 8, backgroundColor: C.pane, borderRadius: R, borderWidth: 1, borderColor: C.line, padding: 18 },
  ev: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.pane, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 10, paddingHorizontal: 12, marginBottom: 8 },
  edate: { width: 48, borderRadius: 12, backgroundColor: C.soft, paddingVertical: 6, alignItems: 'center' },
  emon: { fontFamily: F[700], fontSize: 11, color: C.o2 },
  eday: { fontFamily: F[800], fontSize: 20, color: C.ink },
  et: { fontFamily: F[700], fontSize: 16, color: C.ink },
  et2: { fontFamily: F[400], fontSize: 14, color: C.ink },
  es: { fontFamily: F[400], fontSize: 13, color: C.mut },
  ego: { fontFamily: F[700], fontSize: 12, color: C.o2 },
  trip: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line, borderRadius: 14, padding: 10, paddingHorizontal: 12, marginBottom: 8 },
  del: { fontFamily: F[600], fontSize: 13, color: C.mut },
  ghostS: { minHeight: 38, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center' },
  priS: { minHeight: 38, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.o, justifyContent: 'center' },
  ghost: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center', alignItems: 'center' },
  ghostT: { fontFamily: F[600], fontSize: 14, color: C.ink },
  pri: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: C.o, justifyContent: 'center', alignItems: 'center' },
  priT: { fontFamily: F[700], fontSize: 14, color: '#fff' },
  sheet: { flex: 1, backgroundColor: C.dim, alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { backgroundColor: C.pane, borderRadius: R, padding: 22, width: '100%', maxWidth: 400 },
  bh: { fontSize: 20, fontFamily: F[800], color: C.ink, textAlign: 'center' },
  bp: { color: C.mut, fontFamily: F[400], fontSize: 14, marginTop: 4, textAlign: 'center' },
  flab: { fontFamily: F[600], fontSize: 13, color: C.mut, marginTop: 10, marginBottom: 4 },
  in: { backgroundColor: C.bg, borderWidth: 2, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, minHeight: 44, fontFamily: F[400], fontSize: 16, color: C.ink },
  step: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.bg, borderWidth: 2, borderColor: C.line, borderRadius: 14, minHeight: 44, paddingHorizontal: 10 },
  stepB: { fontSize: 22, color: C.o2, fontFamily: F[700], paddingHorizontal: 4 },
  stepV: { flex: 1, textAlign: 'center', fontFamily: F[600], fontSize: 14, color: C.ink },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center' },
  chipT: { fontFamily: F[600], fontSize: 14, color: C.ink },
  fbtns: { flexDirection: 'row', gap: 8, marginTop: 16 },
  hint: { fontFamily: F[400], fontSize: 12, color: C.mut, marginTop: 10, textAlign: 'center' },
  edl: { fontFamily: F[400], fontSize: 15, color: C.ink, marginTop: 6 },
  badge: { fontFamily: F[600], fontSize: 12, color: C.o },
  rsvp: { flexDirection: 'row', gap: 6, marginTop: 14, marginBottom: 8 },
  rb: { flex: 1, minHeight: 54, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  rbT: { fontFamily: F[600], fontSize: 14, color: C.ink },
  rbN: { fontFamily: F[600], fontSize: 12, color: C.mut },
  ck: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ckT: { fontFamily: F[400], fontSize: 14, color: C.mut },
  names: { fontFamily: F[400], fontSize: 13, color: C.mut, marginTop: 6 },
  cover: { borderRadius: 18, marginBottom: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cpill: { position: 'absolute', left: 10, top: 10, backgroundColor: 'rgba(0,0,0,.45)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  cpillT: { fontFamily: F[700], fontSize: 12, color: '#fff' },
  covs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cov: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  covOn: { borderColor: C.ink },
  gh: { fontFamily: F[700], fontSize: 15, color: C.ink, marginTop: 12, marginBottom: 8 },
  ghs: { fontFamily: F[600], fontSize: 12, color: C.mut },
  guest: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  gn: { fontFamily: F[700], fontSize: 14, color: C.ink },
  gs: { fontFamily: F[400], fontSize: 12, color: C.mut },
  ganon: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  ganonT: { fontFamily: F[800], fontSize: 14, color: C.mut },
  eshare: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  elink: { flex: 1, fontFamily: F[400], fontSize: 13, color: C.mut, backgroundColor: C.bg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 10 },
  outS: { minHeight: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 2, borderColor: C.o, justifyContent: 'center' },
  outT: { fontFamily: F[700], fontSize: 14, color: C.o2 },
  fday: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 10, paddingHorizontal: 12, marginBottom: 6 },
  fbar: { height: 6, borderRadius: 3, backgroundColor: C.soft, marginTop: 5, overflow: 'hidden' },
  fbarI: { height: '100%', borderRadius: 3, backgroundColor: C.o },
  fn: { fontFamily: F[700], fontSize: 13, color: C.o2, textAlign: 'right' },
  today: { minHeight: 28, paddingHorizontal: 10, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center' },
  todayT: { fontFamily: F[700], fontSize: 12, color: C.o2 },
  mlab: { paddingHorizontal: 18, paddingBottom: 8, gap: 2 },
  mhint: { fontFamily: F[600], fontSize: 12, color: C.mut },
  dock: { borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.pane, paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  srow: { flexDirection: 'row', gap: 6 },
  tdy: { width: 52, minHeight: 58, marginVertical: 2, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tdyI: { fontSize: 16, color: C.o2 },
  tdyT: { fontFamily: F[700], fontSize: 11, color: C.o2 },
  sd: { width: SD_W, minHeight: 58, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', gap: 1, borderWidth: 2, borderColor: 'transparent' },
  sdS: { fontFamily: F[600], fontSize: 11, color: C.mut },
  sdB: { fontFamily: F[800], fontSize: 17, color: C.ink },
  crow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 74 },
  seg: { flex: 1, minWidth: 0, flexDirection: 'row', backgroundColor: C.soft, borderRadius: 999, padding: 3, height: 44 },
  segB: { flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: C.o, shadowColor: C.o, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  segT: { fontFamily: F[700], fontSize: 14, color: C.mut },
  wk: { marginHorizontal: 16, gap: 6 },
  wday: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 8, borderRadius: 16, backgroundColor: C.pane, borderWidth: 2, borderColor: 'transparent' },
  wdh: { width: 48, minHeight: 52, borderRadius: 12, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  wdhS: { fontFamily: F[700], fontSize: 11, color: C.o2 },
  wdhB: { fontFamily: F[800], fontSize: 20, color: C.ink },
  wdb: { flex: 1, minWidth: 0, gap: 6, minHeight: 52, justifyContent: 'center' },
  wfree: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  dvh: { flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 16, padding: 14, borderRadius: 20, backgroundColor: C.pane },
  dvn: { width: 62, height: 62, borderRadius: 18, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  dvnT: { fontFamily: F[800], fontSize: 28, color: C.ink },
  dvt: { fontFamily: F[800], fontSize: 19, color: C.ink },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, paddingHorizontal: 18, marginTop: 2 },
  lg: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  lgT: { fontFamily: F[600], fontSize: 12, color: C.mut },
  lgBox: { width: 12, height: 12, borderRadius: 4 },
  ended: { backgroundColor: C.soft, color: C.o2, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontFamily: F[600], fontSize: 13, marginTop: 6, overflow: 'hidden' },
  eown: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 12 },
  toast: { position: 'absolute', bottom: 150, alignSelf: 'center', backgroundColor: C.ink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  toastT: { fontFamily: F[600], fontSize: 14, color: C.bg },
}));
