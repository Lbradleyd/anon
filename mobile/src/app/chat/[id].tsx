import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Avatar } from '@/Avatar';
import { C, HUES, MIN, F, themed } from '@/theme';
import { ME, ago, chatMsgs, dayLabel, dkey, docCount, roll, type Msg } from '@/data';
import { RX, setName, closePoll, delMsg, dismissReport, joinChat, memN, inPeople, noAnon, setNoAnon, lastEv, leaveChat, markRead, myRsvp, muteAlias, myRx, myVote, openEvent, rateWait, react, renameChat, report, reportedMsgs, send, sendEvent, sendPoll, setTest, startLive, state, typing, useStore, vote } from '@/useStore';
import { isCard, preview, renderBody } from '@/messages';
import { ChatEventSheet, EventCard, LinkCard } from '@/EventChip';
import { NewEvent } from '@/Calendar';
import { Empty, InviteIcon } from '@/Empty';
import { Initial } from '@/Profile';
import { NewChat } from '@/NewChat';

const PAGE = 50;

// Chat screen: header (back, icon, name, member count, Add people), message list, composer
// with "You are <alias> here" and the two send buttons.
// Logged-out users see only the login (matches web's gate); the chat opens after sign-in.
export default function ChatRoute() {
  useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  if (!state.user) return <Redirect href={{ pathname: '/login', params: { next: `/chat/${id}` } }} />;
  return <ChatScreen />;
}

function ChatScreen() {
  const { id, invited } = useLocalSearchParams<{ id: string; invited?: string }>();
  const s = useStore();
  const ins = useSafeAreaInsets();
  const [text, setText] = useState('');
  const list = useRef<FlatList<Msg>>(null);
  const [r, setR] = useState(roll);
  const [rep, setRep] = useState<Msg | null>(null);
  const [toast, setToast] = useState('');
  // "Change name" / "Set your name" in the composer (matches web setName()): the name Send as me uses.
  const [nameEd, setNameEd] = useState<string | null>(null);
  // + menu and poll composer (question + 2-4 options)
  const [plus, setPlus] = useState(false);
  const [poll, setPoll] = useState<{ q: string; opts: string[] } | null>(null);
  // + menu → Event: pick an upcoming event (or make one) and drop it in as a card
  const [evPick, setEvPick] = useState<{ pre?: string } | null>(null);
  const [newEv, setNewEv] = useState<string | null>(null);
  // ⋯ chat menu (Test mode, Add people, Chat info) and the chat info sheet (rename = creator only; leave asks first)
  const [menu, setMenu] = useState(false);
  const [info, setInfo] = useState(false);
  const [ren, setRen] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  // Chat info → Add people (the New chat picker in add mode)
  const [adding, setAdding] = useState(false);
  // Reports list inside chat info (creator only) and the calm rate-limit notice above the composer (seconds left)
  const [reps, setReps] = useState(false);
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  // Message paging (Roadmap 11): open on the newest PAGE messages; scrolling to the top or "Load earlier"
  // adds PAGE more and keeps your place. A pill jumps back to the latest and counts new messages while you read older ones.
  const [limit, setLimit] = useState(PAGE);
  const [away, setAway] = useState(false);
  const [fresh, setFresh] = useState(0);
  const atEnd = useRef(true);
  const loading = useRef(false);
  const pos = useRef({ y: 0, h: 0 });
  const lastN = useRef(-1);
  useEffect(() => {
    setLimit(PAGE);
    setFresh(0);
    setAway(false);
    atEnd.current = true;
    lastN.current = -1;
  }, [id]);
  // Opening a chat clears its unread pill; leaving it lets the pill count again.
  useEffect(() => {
    markRead(id);
    startLive();
    return () => markRead(null);
  }, [id]);
  const flash = (t: string) => (setToast(t), setTimeout(() => setToast(''), 2200));
  // Members straight in (R13): people added to a chat are members already, so opening it picks their secret name
  // (no join card), matching web's autoJoin(). Left-out people opening an anon chat still get the left-out card.
  useEffect(() => {
    const ch = s.chats[id];
    if (!ch || s.mine[id] || !inPeople(id) || (ch.anon !== false && noAnon(ME))) return;
    if (joinChat(id, roll())) {
      const m = s.mine[id] as { alias: string } | undefined;
      if (m && ch.anon !== false) flash(`You're ${m.alias} in ${ch.name}`);
    }
  }, [id, !!s.mine[id]]);
  const c = s.chats[id];
  const me = s.mine[id];
  if (!c)
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top, justifyContent: 'center' }}>
        <Empty icon="⚠️" err title="Chat not found" text="You may have left this chat, or the code or link is wrong." btn="Back to chats" onPress={() => router.replace('/')} />
      </View>
    );
  const n = memN(c);
  const own = !!c.owner;
  const muted = c.muted || [];
  const repMine = !!rep && !!me && (rep.mode === 'anon' ? rep.aid === me.mid : !!rep.mine);
  const repMuted = !!rep?.aid && muted.includes(rep.aid);
  // Anonymous messages Off (R11): one Send, named only; poll votes still count by secret alias (counts only).
  const off = c.anon === false;
  const leftOut = noAnon(ME);
  const open = !off && (state.test || n >= MIN);
  const all = chatMsgs(id);
  const shown = all.length > limit ? all.slice(-limit) : all;
  const more = all.length > limit;
  const isMine = (m: Msg) => (m.mode === 'anon' ? m.aid === me?.mid : !!m.mine);
  const loadEarlier = () => {
    if (!more || loading.current) return;
    loading.current = true;
    setLimit((l) => l + PAGE);
  };
  // a day divider above the first message of each day (Today / Yesterday / weekday / date)
  const withDay = (m: Msg, i: number, el: React.ReactNode) =>
    i === 0 || dkey(shown[i - 1].ts) !== dkey(m.ts) ? (
      <>
        <Text style={st.day}>{dayLabel(m.ts)}</Text>
        {el}
      </>
    ) : (
      el
    );
  // Members by name (Roadmap 10): who was added, alphabetical with You first, so the list never hints which secret name is whose.
  const pn = (u: string) => (u === ME ? 'You' : s.people[u]?.name || 'Someone');
  const maker = own ? ME : c.addedBy;
  const ppl = [...new Set(c.people || [])].sort((a, b) => (a === ME ? -1 : b === ME ? 1 : pn(a).localeCompare(pn(b))));
  let h = 0;
  for (const ch of id) h += ch.charCodeAt(0);

  const openInfo = () => (setMenu(false), setRen(null), setLeaving(false), setReps(false), setInfo(true));
  const reported = own ? reportedMsgs(id) : [];
  // true when this device may send now; otherwise shows the countdown notice
  const rateOk = () => {
    const w = rateWait();
    if (w) setWait(w);
    return !w;
  };
  const doLeave = () => {
    setInfo(false);
    leaveChat(id);
    router.canGoBack() ? router.back() : router.replace('/');
  };
  const go = (mode: 'anon' | 'named') => {
    const t = text.trim();
    if (!t || (mode === 'anon' && !open) || !rateOk()) return;
    send(id, mode, t);
    setText('');
    setTimeout(() => list.current?.scrollToEnd({ animated: true }), 50);
  };

  const postPoll = (mode: 'anon' | 'named') => {
    if (!poll || (mode === 'anon' && !open)) return;
    if (!poll.q.trim() || poll.opts.filter((o) => o.trim()).length < 2) return flash(sendPoll(id, mode, poll.q, poll.opts));
    if (!rateOk()) return setPoll(null);
    const err = sendPoll(id, mode, poll.q, poll.opts);
    if (err) return flash(err);
    setPoll(null);
    setTimeout(() => list.current?.scrollToEnd({ animated: true }), 50);
  };

  const postEvent = (evId: string, mode: 'anon' | 'named') => {
    if (mode === 'anon' && !open) return;
    if (!rateOk()) return setEvPick(null);
    const err = sendEvent(id, mode, evId);
    if (err) return flash(err);
    setEvPick(null);
    setTimeout(() => list.current?.scrollToEnd({ animated: true }), 50);
  };
  // Tap an event card: leave the chat and open the event on the Calendar page.
  const showEvent = (evId: string) => {
    openEvent(evId);
    router.canGoBack() ? router.back() : router.replace('/');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[st.head, { paddingTop: ins.top + 8 }]}>
        <Pressable style={st.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityLabel="Back to chats">
          <Text style={st.backT}>←</Text>
        </Pressable>
        <View style={[st.gi, { backgroundColor: HUES[h % HUES.length] }]}>
          <Text style={st.giT}>{c.name.trim()[0].toUpperCase()}</Text>
        </View>
        <Pressable style={{ flex: 1, minWidth: 0 }} onPress={openInfo} accessibilityRole="button" accessibilityLabel={'Chat info: ' + c.name}>
          <Text style={st.h2} numberOfLines={1}>{c.name}</Text>
          <Text style={st.sub} numberOfLines={1}>
            {n} member{n === 1 ? '' : 's'} · {off ? 'anon off' : n < MIN ? `${MIN - n} more to unlock anon` : 'anon unlocked'}
            {c.here ? <Text style={{ color: C.o2 }}>{`  ● ${c.here} here now`}</Text> : null}
          </Text>
        </Pressable>
        <Pressable style={[st.ghost, { width: 40, paddingHorizontal: 0, alignItems: 'center' }]} onPress={() => (setMenu(false), setAdding(true))} accessibilityLabel="Add people">
          <InviteIcon />
        </Pressable>
        <Pressable style={[st.ghost, { width: 40, paddingHorizontal: 0 }]} onPress={() => setMenu(!menu)} accessibilityLabel="Chat options" accessibilityState={{ expanded: menu }}>
          <Text style={st.ghostT}>⋯</Text>
        </Pressable>
      </View>
      {menu ? (
        <View style={[st.pMenu, st.cMenu, { top: ins.top + 62 }]} accessibilityRole="menu">
          <Pressable style={st.pItem} onPress={() => (setMenu(false), setTest(!state.test))} accessibilityRole="menuitem" accessibilityState={{ checked: state.test }}>
            <Text style={st.ghostT}>Test mode: {state.test ? 'on' : 'off'}</Text>
          </Pressable>
          <Pressable style={st.pItem} onPress={() => (setMenu(false), setAdding(true))} accessibilityRole="menuitem">
            <Text style={st.ghostT}>Add people</Text>
          </Pressable>
          <Pressable style={st.pItem} onPress={openInfo} accessibilityRole="menuitem">
            <Text style={st.ghostT}>Chat info</Text>
          </Pressable>
        </View>
      ) : null}

      <Modal visible={info} transparent animationType="fade" onRequestClose={() => setInfo(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={st.iSheet} onPress={() => setInfo(false)}>
            <Pressable style={st.iBox} onPress={() => {}} accessibilityLabel="Chat info">
              <View style={[st.gi, { width: 56, height: 56, borderRadius: 18, backgroundColor: HUES[h % HUES.length] }]}>
                <Text style={[st.giT, { fontSize: 24 }]}>{c.name.trim()[0].toUpperCase()}</Text>
              </View>
              <Text style={[st.jH, { fontSize: 20 }]}>{c.name}</Text>
              <Text style={st.jP}>{n} member{n === 1 ? '' : 's'}{own ? ' · you created it' : ''}</Text>
              <View style={[st.mPill, !off && st.mPillOn]} accessibilityLabel={'Anonymous messages ' + (off ? 'Off' : 'On')}>
                <Text style={{ fontSize: 13 }}>{off ? '👤' : '🎭'}</Text>
                <Text style={[st.mPillT, !off && { color: C.o2 }]}>Anonymous messages {off ? 'Off' : 'On'}</Text>
              </View>
              {off ? (
                <Text style={[st.hint, { fontSize: 13 }]}>Everyone sends as themselves. Poll votes stay anonymous.</Text>
              ) : (<>
              <View style={st.gBar} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: MIN, now: Math.min(n, MIN) }} accessibilityLabel="Members toward anon unlock">
                <View style={[st.gFill, { width: `${Math.min(100, (n / MIN) * 100)}%` }]}>
                  <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} preserveAspectRatio="none">
                    <Defs>
                      <LinearGradient id={'gb' + id.replace(/\W/g, '')} x1="0" y1="0" x2="1" y2="0">
                        <Stop offset="0" stopColor={C.pk} />
                        <Stop offset="0.5" stopColor={C.o} />
                        <Stop offset="1" stopColor={C.o2} />
                      </LinearGradient>
                    </Defs>
                    <Rect width="100%" height="100%" fill={`url(#gb${id.replace(/\W/g, '')})`} />
                  </Svg>
                </View>
              </View>
              <Text style={[st.hint, { fontSize: 13 }]}>{n >= MIN ? `Anon unlocked · ${n}/${MIN}+ members` : `${n}/${MIN} members · ${MIN - n} more to unlock anon${state.test ? ' (test mode on)' : ''}`}</Text>
              </>)}
              {me && !off ? (
                <View style={st.iMe}>
                  <Avatar seed={me.seed} size={38} />
                  <View style={{ flexShrink: 1 }}>
                    <Text style={st.meT}>You are <Text style={st.meB}>{me.alias}</Text> here</Text>
                    <Text style={[st.hint, { fontSize: 12 }]}>Only this chat knows this name.</Text>
                  </View>
                </View>
              ) : me || ppl.includes(ME) ? (
                <View style={st.iMe}>
                  <Initial size={38} name={state.user?.name || state.myName} />
                  <View style={{ flexShrink: 1 }}>
                    <Text style={st.meT}>You send as <Text style={st.meB}>{state.user?.name || state.myName}</Text> here</Text>
                    <Text style={[st.hint, { fontSize: 12 }]}>Everyone in this chat sees your name.</Text>
                  </View>
                </View>
              ) : null}
              <Text style={[st.hint, { fontSize: 12 }]} accessibilityLabel="Storage">{`${all.length} message${all.length === 1 ? '' : 's'} · stored in ${docCount(id)} doc${docCount(id) === 1 ? '' : 's'}`}</Text>
              <View style={st.mList} accessibilityLabel="Members">
                <Text style={st.mH}>{ppl.length ? `Members · ${ppl.length}` : 'Members'}</Text>
                <Pressable style={({ pressed }) => [st.mRow, pressed && { backgroundColor: C.soft }]} onPress={() => (setInfo(false), setAdding(true))} accessibilityRole="button" accessibilityLabel="Add people">
                  <View style={st.mAdd}><Text style={st.mAddT}>+</Text></View>
                  <Text style={[st.mName, { color: C.o2, fontFamily: F[700] }]}>Add people</Text>
                </Pressable>
                {ppl.length ? (
                  <ScrollView style={{ maxHeight: 180 }}>
                    {ppl.map((u) => (
                      <View key={u} style={st.mRow}>
                        <Initial size={32} name={pn(u)} />
                        <Text style={st.mName} numberOfLines={1}>{pn(u)}</Text>
                        {u === maker ? <Text style={st.mTag}>created it</Text> : null}
                      </View>
                    ))}
                  </ScrollView>
                ) : null}
                {ppl.length && off ? null : <Text style={[st.hint, { fontSize: 12, textAlign: 'left' }]}>{ppl.length ? "Secret names aren't linked to these names." : 'People you add show here by name.'}</Text>}
              </View>
              {ren !== null ? (
                <View style={[st.pRow, { alignSelf: 'stretch' }]}>
                  <TextInput style={[st.pIn, { flex: 1 }]} value={ren} onChangeText={setRen} maxLength={40} autoFocus accessibilityLabel="Chat name" placeholderTextColor={C.mut} />
                  <Pressable style={[st.pri, { flex: 0, paddingHorizontal: 18 }]} onPress={() => (renameChat(id, ren) ? (setRen(null), flash('Chat renamed')) : flash('Add a name'))}>
                    <Text style={st.priT}>Save</Text>
                  </Pressable>
                </View>
              ) : null}
              {reps ? (
                <>
                  <Text style={st.jP}>Reports show the message and how many people flagged it, never who.</Text>
                  <ScrollView style={st.repList} contentContainerStyle={{ gap: 10 }}>
                    {reported.length ? (
                      reported.map((m) => {
                        const mt = m.mode === 'anon' && !!m.aid && muted.includes(m.aid);
                        return (
                          <View key={m.id} style={st.repItem}>
                            <Text style={st.meT} numberOfLines={4}>{preview(m).slice(0, 200) || '(no text)'}</Text>
                            <Text style={[st.hint, { fontSize: 12, textAlign: 'left' }]}>
                              {m.reports} report{m.reports === 1 ? '' : 's'} · {m.mode === 'anon' ? m.alias : m.name || 'someone'} · {ago(m.ts)}
                            </Text>
                            <View style={st.repBtns}>
                              <Pressable style={st.repPri} onPress={() => (delMsg(id, m.id), flash('Message removed'))}>
                                <Text style={[st.priT, { fontSize: 13 }]}>Delete</Text>
                              </Pressable>
                              {m.mode === 'anon' && m.aid ? (
                                <Pressable style={st.repOut} onPress={() => (muteAlias(id, m.aid!, !mt), flash((m.alias || '') + (mt ? ' unmuted' : ' muted')))}>
                                  <Text style={[st.outT, { fontSize: 13 }]}>{mt ? 'Unmute ' : 'Mute '}{m.alias}</Text>
                                </Pressable>
                              ) : null}
                              <Pressable style={st.repGhost} onPress={() => (dismissReport(id, m.id), flash('Report dismissed'))}>
                                <Text style={[st.ghostT, { fontSize: 13 }]}>Dismiss</Text>
                              </Pressable>
                            </View>
                          </View>
                        );
                      })
                    ) : (
                      <Text style={st.jP}>No open reports. Nice and kind in here.</Text>
                    )}
                  </ScrollView>
                  <Pressable style={[st.jGhost, { alignSelf: 'stretch', flex: 0 }]} onPress={() => setReps(false)}>
                    <Text style={st.ghostT}>Back</Text>
                  </Pressable>
                </>
              ) : leaving && me ? (
                <>
                  <Text style={st.jP}>{own ? 'You created this chat. If you leave, nobody can rename it or remove messages' + (off ? '.' : `, and ${me.alias} is gone for good.`) : off ? 'You can be added back by anyone in the chat.' : `${me.alias} is gone for good. If you rejoin you get a new secret name.`}</Text>
                  <Pressable style={[st.pri, { alignSelf: 'stretch', flex: 0 }]} onPress={doLeave}>
                    <Text style={st.priT}>Leave {c.name}</Text>
                  </Pressable>
                  <Pressable style={[st.jGhost, { alignSelf: 'stretch', flex: 0 }]} onPress={() => setLeaving(false)}>
                    <Text style={st.ghostT}>Cancel</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  {own ? (
                    <Pressable style={[st.out, { alignSelf: 'stretch', flex: 0 }]} onPress={() => (setRen(null), setReps(true))} accessibilityLabel={`Reports, ${reported.length} open`}>
                      <Text style={st.outT}>Reports{reported.length ? ` (${reported.length})` : ''}</Text>
                    </Pressable>
                  ) : null}
                  {own ? (
                    <Pressable style={[st.out, { alignSelf: 'stretch', flex: 0 }]} onPress={() => setRen(ren === null ? c.name : null)}>
                      <Text style={st.outT}>Rename chat</Text>
                    </Pressable>
                  ) : null}
                  {me ? (
                    <Pressable style={[st.jGhost, { alignSelf: 'stretch', flex: 0 }]} onPress={() => (setRen(null), setLeaving(true))}>
                      <Text style={[st.ghostT, { color: C.o2 }]}>Leave chat</Text>
                    </Pressable>
                  ) : null}
                  <Pressable style={[st.jGhost, { alignSelf: 'stretch', flex: 0 }]} onPress={() => setInfo(false)}>
                    <Text style={st.ghostT}>Done</Text>
                  </Pressable>
                </>
              )}
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={adding} transparent animationType="fade" onRequestClose={() => setAdding(false)}>
        <Pressable style={st.iSheet} onPress={() => setAdding(false)}>
          <Pressable style={[st.iBox, { alignItems: 'stretch' }]} onPress={() => {}} accessibilityLabel="Add people">
            {adding ? (
              <NewChat
                addTo={id}
                onClose={() => setAdding(false)}
                onMade={() => {
                  const k = memN(s.chats[id]);
                  setAdding(false);
                  flash(`Added. ${k} members now`);
                }}
              />
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={!!rep} transparent animationType="fade" onRequestClose={() => setRep(null)}>
        <Pressable style={st.iSheet} onPress={() => setRep(null)}>
          <Pressable style={st.iBox} onPress={() => {}} accessibilityLabel="Message options">
            <View style={st.rxPick}>
              {RX.map((e) => (
                <Pressable key={e} style={st.rxP} accessibilityLabel={'React ' + e} onPress={() => (rep && react(id, rep.id, e), setRep(null))}>
                  <Text style={{ fontSize: 26 }}>{e}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={st.jH}>{own ? 'Message options' : repMine ? 'React' : 'Report message?'}</Text>
            <Text style={st.jP}>{own ? 'You created this chat, so you can remove any message for everyone.' : repMine ? 'Reactions show counts only, never who.' : "The chat creator will review it. The sender won't know it was you."}</Text>
            <Text style={st.rQuote} numberOfLines={4}>{(rep ? preview(rep) : '').slice(0, 200) || '(no text)'}</Text>
            {own ? (
              <Pressable
                style={[st.pri, { alignSelf: 'stretch', flex: 0 }]}
                onPress={() => {
                  if (rep) delMsg(id, rep.id);
                  setRep(null);
                  flash('Message removed');
                }}>
                <Text style={st.priT}>Delete for everyone</Text>
              </Pressable>
            ) : null}
            {own && !repMine && rep?.mode === 'anon' && rep.aid ? (
              <Pressable
                style={[st.out, { alignSelf: 'stretch', flex: 0 }]}
                onPress={() => {
                  if (rep?.aid) muteAlias(id, rep.aid, !repMuted);
                  setRep(null);
                  flash(`${rep?.alias} ${repMuted ? 'unmuted' : 'muted'}`);
                }}>
                <Text style={st.outT}>{(repMuted ? 'Unmute ' : 'Mute ') + rep.alias}</Text>
              </Pressable>
            ) : null}
            {repMine ? null : (
              <Pressable
                style={[own ? st.out : st.pri, { alignSelf: 'stretch', flex: 0 }]}
                onPress={() => {
                  if (rep) report(id, rep.ts, rep.id);
                  setRep(null);
                  flash('Reported. Thanks for keeping it kind.');
                }}>
                <Text style={own ? st.outT : st.priT}>Report</Text>
              </Pressable>
            )}
            <Pressable style={[st.jGhost, { alignSelf: 'stretch', flex: 0 }]} onPress={() => setRep(null)}>
              <Text style={st.ghostT}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <ChatEventSheet open={!!evPick} pre={evPick?.pre} canAnon={open} off={off} onClose={() => setEvPick(null)} onSend={postEvent} onNew={() => (setEvPick(null), setNewEv(dkey(Date.now())))} />
      <NewEvent day={newEv} onClose={() => setNewEv(null)} onDone={(_start, msg) => { setNewEv(null); setEvPick({ pre: lastEv }); flash(msg); }} flash={flash} />
      <Modal visible={!!poll} transparent animationType="fade" onRequestClose={() => setPoll(null)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={st.iSheet} onPress={() => setPoll(null)}>
            <Pressable style={[st.iBox, { alignItems: 'stretch' }]} onPress={() => {}} accessibilityLabel="New poll">
              <Text style={[st.jH, { textAlign: 'left' }]}>New poll</Text>
              <Text style={[st.jP, { textAlign: 'left' }]}>Votes will show counts only, never who.</Text>
              <TextInput style={st.pIn} value={poll?.q || ''} onChangeText={(q) => poll && setPoll({ ...poll, q })} placeholder="Ask a question" placeholderTextColor={C.mut} maxLength={140} autoFocus accessibilityLabel="Poll question" />
              {(poll?.opts || []).map((o, i) => (
                <View key={i} style={st.pRow}>
                  <TextInput
                    style={[st.pIn, { flex: 1 }]}
                    value={o}
                    onChangeText={(t) => poll && setPoll({ ...poll, opts: poll.opts.map((x, j) => (j === i ? t : x)) })}
                    placeholder={'Option ' + (i + 1)}
                    placeholderTextColor={C.mut}
                    maxLength={60}
                    accessibilityLabel={'Option ' + (i + 1)}
                  />
                  <Pressable
                    style={[st.pX, poll!.opts.length <= 2 && { opacity: 0.4 }]}
                    disabled={poll!.opts.length <= 2}
                    onPress={() => poll && setPoll({ ...poll, opts: poll.opts.filter((_, j) => j !== i) })}
                    accessibilityLabel="Remove option">
                    <Text style={st.ghostT}>×</Text>
                  </Pressable>
                </View>
              ))}
              {poll && poll.opts.length < 4 ? (
                <Pressable onPress={() => setPoll({ ...poll, opts: [...poll.opts, ''] })} style={{ alignSelf: 'center', padding: 6 }}>
                  <Text style={st.linkT}>+ Add option</Text>
                </Pressable>
              ) : null}
              {off ? (
                <>
                  <Text style={[st.hint, { fontSize: 12 }]}>Anonymous messages are off here, so the poll shows your name. Votes stay anonymous.</Text>
                  <Pressable style={[st.pri, { flex: 0 }]} onPress={() => postPoll('named')} accessibilityLabel="Send poll">
                    <Text style={st.priT}>Send poll</Text>
                  </Pressable>
                </>
              ) : (
              <View style={st.btns}>
                <Pressable style={[st.pri, !open && { opacity: 0.45 }]} disabled={!open} onPress={() => postPoll('anon')}>
                  <Text style={st.priT}>Send as Anon</Text>
                </Pressable>
                <Pressable style={st.out} onPress={() => postPoll('named')}>
                  <Text style={st.outT}>Send as me</Text>
                </Pressable>
              </View>
              )}
              <Pressable style={[st.jGhost, { flex: 0 }]} onPress={() => setPoll(null)}>
                <Text style={st.ghostT}>Cancel</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {!me ? (
        <View style={st.jWrap}>
          <View style={st.jCard}>
            {c.addedBy ? (
              <Text style={st.invBan}>
                {s.people[c.addedBy]?.name || 'A friend'} added you to <Text style={{ fontFamily: F[700], color: C.ink }}>{c.name}</Text> · {(c.people || []).length || n} people
              </Text>
            ) : invited ? (
              <Text style={st.invBan} accessibilityLabel={`You're invited to ${c.name}, ${n} members`}>
                You're invited to <Text style={{ fontFamily: F[700], color: C.ink }}>{c.name}</Text> · {n} member{n === 1 ? '' : 's'}
              </Text>
            ) : null}
            {!off && leftOut ? (
              <>
                <Text style={{ fontSize: 40 }}>🙈</Text>
                <Text style={st.jH}>You're left out of anonymous chats</Text>
                <Text style={st.jP}>This chat allows anonymous messages, so you can't join it while "Leave me out of anonymous chats" is on.</Text>
              </>
            ) : off ? (
              <>
                <Text style={{ fontSize: 40 }}>🗣️</Text>
                <Text style={st.jP}>Anonymous messages are off in this chat</Text>
                <Text style={st.jH}>You'll send as {state.myName || 'yourself'}</Text>
                <Text style={st.jP}>Everyone here sends under their own name. Poll votes stay anonymous: only counts show.</Text>
              </>
            ) : (
              <>
                <Avatar seed={r.seed} size={72} />
                <Text style={st.jP}>In this chat you will be</Text>
                <Text style={st.jH}>{r.alias}</Text>
                <Text style={st.jP}>Nobody, including you, can link this name to your other chats.</Text>
              </>
            )}
            {!off && leftOut ? (
            <View style={[st.btns, { alignSelf: 'stretch', marginTop: 8 }]}>
              <Pressable style={st.jGhost} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
                <Text style={st.ghostT}>Not now</Text>
              </Pressable>
              <Pressable style={st.pri} onPress={() => setNoAnon(false)} accessibilityLabel="Include me in anonymous chats">
                <Text style={st.priT}>Include me</Text>
              </Pressable>
            </View>
            ) : (
            <View style={[st.btns, { alignSelf: 'stretch', marginTop: 8 }]}>
              {off ? null : (
              <Pressable style={st.jGhost} onPress={() => setR(roll())}>
                <Text style={st.ghostT}>Reroll</Text>
              </Pressable>
              )}
              <Pressable style={st.pri} onPress={() => joinChat(id, r)}>
                <Text style={st.priT}>Join chat</Text>
              </Pressable>
            </View>
            )}
          </View>
        </View>
      ) : (
      <>
      <View style={{ flex: 1 }}>
      <FlatList
        ref={list}
        data={shown}
        // event cards read live events: re-render when counts or my RSVP change
        extraData={s.events.map((e) => `${e.id}:${e.going}/${e.maybe}/${e.cant}:${myRsvp[e.id]?.k || ''}`).join()}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        scrollEventThrottle={64}
        onScroll={(e) => {
          const { contentOffset: o, contentSize: z, layoutMeasurement: l } = e.nativeEvent;
          const fromEnd = z.height - o.y - l.height;
          pos.current = { y: o.y, h: z.height };
          atEnd.current = fromEnd < 80;
          setAway(fromEnd > 400);
          if (atEnd.current && fresh) setFresh(0);
          if (o.y < 40 && more) loadEarlier();
        }}
        onContentSizeChange={(_, h) => {
          // after loading older messages, keep the message you were reading in place
          if (loading.current) {
            loading.current = false;
            list.current?.scrollToOffset({ offset: Math.max(0, h - pos.current.h + pos.current.y), animated: false });
            pos.current.h = h;
            return;
          }
          const n = all.length, last = all[n - 1], grew = lastN.current >= 0 && n > lastN.current;
          if (grew && !atEnd.current && last && !isMine(last)) setFresh((f) => f + n - lastN.current);
          lastN.current = n;
          if (atEnd.current || (grew && last && isMine(last))) list.current?.scrollToEnd({ animated: false });
          pos.current.h = h;
        }}
        ListHeaderComponent={
          shown.length ? (
            more ? (
              <Pressable style={st.earlier} onPress={loadEarlier} accessibilityRole="button" accessibilityLabel="Load earlier messages">
                <Text style={st.earlierT}>Load earlier messages</Text>
              </Pressable>
            ) : (
              <Text style={st.start}>This is the start of {c.name}</Text>
            )
          ) : undefined
        }
        ListEmptyComponent={
          <Empty
            icon={off ? <Text style={{ fontSize: 40 }}>💬</Text> : <Avatar seed={me.seed} size={52} />}
            title="No messages yet"
            text={off ? 'Say hi. Anonymous messages are off here, so everyone sends as themselves.' : open ? `Say hi. As ${me.alias} nobody knows it's you.` : `Say hi as yourself, or add ${Math.max(0, MIN - n)} more to unlock anonymous sending.`}
            btn={open || off ? undefined : 'Add people'}
            outline
            onPress={() => setAdding(true)}
          />
        }
        renderItem={({ item: m, index }) => withDay(m, index, (() => {
          if (m.deleted) return <Text style={[st.sys, { fontStyle: 'italic' }]}>Message removed by the chat creator</Text>;
          const mu = m.mode === 'anon' && !!m.aid && muted.includes(m.aid);
          if (mu && !own) return null;
          const mine = m.mode === 'anon' ? m.aid === me.mid : !!m.mine;
          const who = m.mode === 'anon' ? m.alias : m.name;
          return (
            <View style={[st.m, mine && st.mMe, mu && { opacity: 0.45 }]}>
              {m.mode === 'anon' ? (
                <Avatar seed={m.seed || 0} />
              ) : (
                <Initial size={34} name={m.name || '?'} />
              )}
              <View style={{ flexShrink: 1 }}>
                <Text style={[st.who, mine && { textAlign: 'right' }]}>
                  {mine ? 'You' + (m.mode === 'anon' ? ` (${who})` : '') : who}
                  {m.mode === 'named' ? '  ' : ''}
                  {m.mode === 'named' ? <Text style={st.namedTag}> named </Text> : null}
                  {mu ? <Text style={st.mutedTag}> muted </Text> : null} · {ago(m.ts)}
                </Text>
                <Pressable
                  style={isCard(m) ? [st.card, mine && st.cardMe, m.type === 'event' && st.evCard] : [st.b, mine && st.bMe]}
                  onLongPress={() => setRep(m)}
                  delayLongPress={350}
                  accessibilityHint="Long-press to react or for message options">
                  {renderBody(m, mine, {
                    owner: own,
                    pick: myVote[id + '/' + m.id],
                    vote: (i) => (vote(id, m.id, i) ? null : flash('This poll is closed')),
                    close: () => (closePoll(id, m.id), flash('Poll closed')),
                    ev: (x) => <EventCard id={x.ev || ''} title={x.title} onOpen={showEvent} flash={flash} />,
                    link: (eid) => <LinkCard id={eid} onOpen={showEvent} />,
                  })}
                </Pressable>
                {RX.some((e) => (m.rx?.[e] || 0) > 0) ? (
                  <View style={[st.rxs, mine && { justifyContent: 'flex-end' }]}>
                    {RX.filter((e) => (m.rx?.[e] || 0) > 0).map((e) => {
                      const on = myRx[id + '/' + m.id] === e;
                      return (
                        <Pressable key={e} style={[st.rx, on && st.rxOn]} onPress={() => react(id, m.id, e)} accessibilityLabel={`${e} ${m.rx![e]}`}>
                          <Text style={[st.rxT, on && { color: C.o }]}>{e + ' ' + m.rx![e]}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            </View>
          );
        })())}
      />
      {away || fresh ? (
        <Pressable
          style={st.jump}
          onPress={() => (setFresh(0), list.current?.scrollToEnd({ animated: true }))}
          accessibilityRole="button"
          accessibilityLabel={fresh ? `${fresh} new messages, jump to latest` : 'Jump to latest'}>
          <Text style={st.jumpT}>{fresh ? `↓ ${fresh} new message${fresh === 1 ? '' : 's'}` : '↓ Latest'}</Text>
        </Pressable>
      ) : null}
      </View>

      {/* Never says who: only that someone in this chat is typing. */}
      <Text style={[st.typing, !typing[id] && { opacity: 0 }]} accessibilityLiveRegion="polite">
        {typing[id] ? 'someone is typing…' : ' '}
      </Text>
      {wait > 0 ? (
        <Text style={st.rate} accessibilityLiveRegion="polite">
          Easy there. You can send again in {wait}s.
        </Text>
      ) : null}
      <View style={[st.comp, { paddingBottom: ins.bottom + 10 }]}>
        <View style={st.meRow}>
          {off ? (
            <>
              <Initial size={26} name={state.myName || '?'} />
              <Text style={st.meT} numberOfLines={1}>{state.myName ? <>Sending as <Text style={st.meB}>{state.myName}</Text></> : 'Add your name to send'}</Text>
            </>
          ) : (
            <>
              <Avatar seed={me.seed} size={26} />
              <Text style={st.meT} numberOfLines={1}>
                You are <Text style={st.meB}>{me.alias}</Text> here{state.myName ? <> · named as <Text style={st.meB}>{state.myName}</Text></> : null}
              </Text>
            </>
          )}
          <Pressable onPress={() => setNameEd(state.myName)} accessibilityRole="button" hitSlop={8} style={{ marginLeft: 'auto' }}>
            <Text style={[st.linkT, { fontSize: 13 }]}>{state.myName ? 'Change name' : 'Set your name'}</Text>
          </Pressable>
        </View>
        {plus ? (
          <View style={st.pMenu} accessibilityRole="menu">
            <Pressable style={st.pItem} onPress={() => (setPlus(false), setPoll({ q: '', opts: ['', ''] }))} accessibilityRole="menuitem">
              <Text style={st.ghostT}>📊  Poll</Text>
            </Pressable>
            <Pressable style={st.pItem} onPress={() => (setPlus(false), setEvPick({}))} accessibilityRole="menuitem">
              <Text style={st.ghostT}>📅  Event</Text>
            </Pressable>
          </View>
        ) : null}
        <View style={st.tRow}>
        <Pressable style={st.plus} onPress={() => setPlus(!plus)} accessibilityLabel="More: poll or event" accessibilityState={{ expanded: plus }}>
          <Text style={st.plusT}>+</Text>
        </Pressable>
        <TextInput style={[st.input, { flex: 1, minWidth: 0 }]} value={text} onChangeText={setText} placeholder="Message" placeholderTextColor={C.mut} multiline maxLength={1000} />
        {/* Both send buttons stay on the composer row; short labels, full names for VoiceOver. */}
        {off ? (
        <Pressable style={[st.pri, st.sendSm]} onPress={() => go('named')} accessibilityLabel="Send">
          <Text style={st.priT}>Send</Text>
        </Pressable>
        ) : (<>
        <Pressable style={[st.pri, st.sendSm, !open && { opacity: 0.45 }]} disabled={!open} onPress={() => go('anon')} accessibilityLabel="Send as Anon" accessibilityState={{ disabled: !open }}>
          <Text style={st.priT}>Anon</Text>
        </Pressable>
        <Pressable style={[st.out, st.sendSm]} onPress={() => go('named')} accessibilityLabel="Send as me">
          <Text style={st.outT}>Me</Text>
        </Pressable>
        </>)}
        </View>
        <View style={st.hintRow}>
          <Text style={[st.hint, { flexShrink: 1 }]} numberOfLines={1}>
            {off
              ? 'Anon is off here. Poll votes stay anonymous.'
              : open
              ? (state.test && n < MIN ? 'Test mode is on: anon unlocked early.' : 'Anon shows only your secret name.')
              : `Anon unlocks at ${MIN} (${n} now).`}
          </Text>
          {!open && !off ? (
            <Pressable onPress={() => setTest(true)} accessibilityRole="button" hitSlop={8}>
              <Text style={[st.linkT, { fontSize: 12 }]}>Try it now (test mode)</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      </>
      )}
      <Modal visible={nameEd !== null} transparent animationType="fade" onRequestClose={() => setNameEd(null)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={st.iSheet} onPress={() => setNameEd(null)}>
            <Pressable style={[st.iBox, { alignItems: 'stretch' }]} onPress={() => {}} accessibilityLabel="Your name">
              <Text style={[st.h2, { textAlign: 'center' }]}>{state.myName ? 'Change your name' : 'Set your name'}</Text>
              <Text style={[st.hint, { fontSize: 13, textAlign: 'center' }]}>Shown only on messages you send as yourself. Anon messages never show it.</Text>
              <TextInput style={st.pIn} value={nameEd || ''} onChangeText={setNameEd} maxLength={24} autoFocus placeholder="First name" placeholderTextColor={C.mut} accessibilityLabel="First name" returnKeyType="done"
                onSubmitEditing={() => { const v = (nameEd || '').trim(); if (v) (setName(v), setNameEd(null), flash('Name saved')); }} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable style={st.out} onPress={() => setNameEd(null)}><Text style={st.outT}>Cancel</Text></Pressable>
                <Pressable style={[st.pri, !(nameEd || '').trim() && { opacity: 0.45 }]} disabled={!(nameEd || '').trim()}
                  onPress={() => { setName((nameEd || '').trim()); setNameEd(null); flash('Name saved'); }}>
                  <Text style={st.priT}>Save</Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
      {toast ? (
        <View style={[st.toast, { top: ins.top + 70 }]} pointerEvents="none" accessibilityLiveRegion="polite">
          <Text style={st.toastT}>{toast}</Text>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const st = themed(() => StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 12, backgroundColor: C.pane, borderBottomWidth: 1, borderBottomColor: C.line },
  back: { backgroundColor: C.soft, borderRadius: 999, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backT: { fontSize: 18, color: C.ink, fontFamily: F[700] },
  gi: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  giT: { color: '#fff', fontFamily: F[800], fontSize: 17 },
  h2: { fontSize: 18, fontFamily: F[800], color: C.ink },
  sub: { fontFamily: F[400], fontSize: 13, color: C.mut },
  typing: { fontFamily: F[600], fontSize: 13, color: C.mut, fontStyle: 'italic', paddingHorizontal: 18, paddingBottom: 4 },
  ghost: { backgroundColor: C.soft, borderRadius: 999, minHeight: 40, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center' },
  ghostT: { color: C.ink, fontFamily: F[600] },
  day: { alignSelf: 'center', fontFamily: F[600], fontSize: 12, color: C.mut, paddingVertical: 4, marginBottom: 10, letterSpacing: 0.3 },
  start: { alignSelf: 'center', fontFamily: F[400], fontSize: 13, color: C.mut, paddingTop: 4, paddingBottom: 12 },
  earlier: { alignSelf: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, marginBottom: 12 },
  earlierT: { fontFamily: F[600], fontSize: 13, color: C.ink },
  jump: { position: 'absolute', alignSelf: 'center', bottom: 10, backgroundColor: C.o, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  jumpT: { fontFamily: F[700], fontSize: 13, color: '#fff' },
  sys: { alignSelf: 'center', fontFamily: F[400], fontSize: 13, color: C.mut, backgroundColor: C.soft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, overflow: 'hidden' },
  m: { flexDirection: 'row', gap: 8, alignItems: 'flex-end', maxWidth: '86%' },
  mMe: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
  who: { fontSize: 12, fontFamily: F[600], color: C.mut, marginHorizontal: 4, marginBottom: 2 },
  namedTag: { fontSize: 11, color: '#fff', backgroundColor: C.pk, fontFamily: F[700] },
  b: { backgroundColor: C.them, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderBottomRightRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 14, paddingVertical: 9 },
  bMe: { backgroundColor: C.o, borderBottomLeftRadius: 20, borderBottomRightRadius: 6 },
  bT: { fontFamily: F[400], fontSize: 16, color: C.ink, lineHeight: 22 },
  mutedTag: { fontSize: 11, color: C.ink, backgroundColor: C.soft, fontFamily: F[600] },
  comp: { backgroundColor: C.pane, borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 16, paddingTop: 10, gap: 8 },
  meRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meT: { fontFamily: F[400], fontSize: 13, color: C.mut, flexShrink: 1 },
  meB: { color: C.ink, fontFamily: F[700] },
  input: { backgroundColor: C.pane, borderWidth: 2, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 11, minHeight: 46, maxHeight: 140, fontFamily: F[400], fontSize: 16, color: C.ink },
  btns: { flexDirection: 'row', gap: 8 },
  pri: { flex: 1, backgroundColor: C.o, borderRadius: 999, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  priT: { color: '#fff', fontFamily: F[700], fontSize: 16 },
  out: { flex: 1, borderWidth: 2, borderColor: C.o, borderRadius: 999, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  outT: { color: C.o, fontFamily: F[700], fontSize: 16 },
  hint: { fontFamily: F[400], fontSize: 12, color: C.mut },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sendSm: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', paddingHorizontal: 14 },
  invBan: { fontFamily: F[400], fontSize: 14, color: C.mut, textAlign: 'center', backgroundColor: C.soft, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, alignSelf: 'stretch', overflow: 'hidden', marginBottom: 10 },
  iLink: { fontFamily: F[400], fontSize: 13, color: C.mut, backgroundColor: C.soft, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, alignSelf: 'stretch', textAlign: 'center', overflow: 'hidden' },
  iCodeSm: { fontFamily: F[700], fontSize: 15, letterSpacing: 1, color: C.ink, backgroundColor: C.soft, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 12, overflow: 'hidden', marginBottom: 4 },
  jWrap: { flex: 1, justifyContent: 'center', padding: 20 },
  jCard: { backgroundColor: C.pane, borderRadius: 24, padding: 24, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.line },
  jH: { fontSize: 24, fontFamily: F[800], color: C.ink, textAlign: 'center' },
  jP: { fontFamily: F[400], fontSize: 14, color: C.mut, textAlign: 'center', lineHeight: 20 },
  rate: { marginHorizontal: 16, marginBottom: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: C.soft, color: C.mut, fontFamily: F[600], fontSize: 13, textAlign: 'center', overflow: 'hidden' },
  repList: { alignSelf: 'stretch', maxHeight: 320 },
  repItem: { backgroundColor: C.soft, borderRadius: 14, padding: 12, gap: 6 },
  repBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  repPri: { backgroundColor: C.o, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  repOut: { borderWidth: 2, borderColor: C.o, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  repGhost: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  iSheet: { flex: 1, backgroundColor: C.dim, justifyContent: 'center', padding: 16 },
  rxPick: { flexDirection: 'row', gap: 4, backgroundColor: C.bg, borderRadius: 999, padding: 6, borderWidth: 1, borderColor: C.line },
  rxP: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  rxs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  rx: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: C.pane, borderWidth: 1, borderColor: C.line },
  rxOn: { borderColor: C.o },
  rxT: { fontSize: 13, color: C.ink, fontFamily: F[600] },
  iBox: { backgroundColor: C.pane, borderRadius: 24, padding: 24, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.line },
  qr: { backgroundColor: '#fff', padding: 12, borderRadius: 14, marginBottom: 4 },
  rQuote: { alignSelf: 'stretch', fontFamily: F[400], fontSize: 15, color: C.ink, backgroundColor: C.soft, borderRadius: 14, padding: 12, overflow: 'hidden' },
  toast: { position: 'absolute', alignSelf: 'center', backgroundColor: C.ink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  toastT: { color: C.bg, fontFamily: F[600], fontSize: 14 },
  card: { backgroundColor: C.them, borderWidth: 1, borderColor: C.line, borderRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 14, paddingVertical: 12 },
  evCard: { paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' },
  cardMe: { borderColor: C.o, borderBottomLeftRadius: 20, borderBottomRightRadius: 6 },
  tRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  plus: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  plusT: { color: C.o2, fontSize: 26, fontFamily: F[700], lineHeight: 28 },
  pMenu: { alignSelf: 'flex-start', backgroundColor: C.pane, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 6 },
  pItem: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  pIn: { backgroundColor: C.bg, borderWidth: 2, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, minHeight: 46, fontFamily: F[400], fontSize: 16, color: C.ink },
  pRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  pX: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  linkT: { color: C.o, fontFamily: F[600], fontSize: 14 },
  cMenu: { position: 'absolute', right: 14, zIndex: 20, elevation: 6 },
  gBar: { alignSelf: 'stretch', height: 8, borderRadius: 99, backgroundColor: C.line, overflow: 'hidden' },
  gFill: { height: '100%', borderRadius: 99, backgroundColor: C.o, overflow: 'hidden' },
  mPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 99, paddingVertical: 5, paddingHorizontal: 12, backgroundColor: C.them },
  mPillOn: { backgroundColor: C.soft },
  mPillT: { fontFamily: F[700], fontSize: 13, color: C.ink },
  mAdd: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  mAddT: { fontFamily: F[800], fontSize: 20, color: C.o2, marginTop: -2 },
  mTag: { fontFamily: F[700], fontSize: 11, color: C.o2, backgroundColor: C.soft, borderRadius: 99, paddingVertical: 2, paddingHorizontal: 8, overflow: 'hidden' },
  mList: { alignSelf: 'stretch', gap: 2 },
  mH: { fontFamily: F[700], fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: C.mut, marginBottom: 2 },
  mRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  mName: { flex: 1, fontFamily: F[600], fontSize: 15, color: C.ink },
  iMe: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.soft, borderRadius: 14, padding: 10 },
  jGhost: { flex: 1, backgroundColor: C.soft, borderRadius: 999, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
}));
