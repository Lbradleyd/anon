import { useRef, useState, type ComponentRef } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { C, F, R, themed } from './theme';
import { ago, evIdIn, store, type Post, type Reply } from './data';
import { Avatar, NameAv, ReplyIcon } from './Avatar';
import { Empty } from './Empty';
import { EventChip, LinkCard } from './EventChip';
import { IdeaBox } from './Idea';
import { addReply, delPost, delReply, liked, likePost, replyAlias, replyWait, reportedPosts, reportedReplies, reportReply, state, useStore } from './useStore';

// Reply thread on a Home post (matches web's drawThread()). Anon replies get their own alias for this
// post, never a name; named replies show only the name.
const MAX = 300;

function Face({ anon, seed, name, size }: { anon: boolean; seed?: number; name?: string; size: number }) {
  return anon ? (
    <Avatar seed={seed || 0} size={size} />
  ) : (
    <NameAv name={name} size={size} />
  );
}

// Tap once, then "Tap again to …" for 3 s (web's delReply()).
function Sure({ label, onYes, big }: { label: string; onYes: () => void; big?: boolean }) {
  const [sure, setSure] = useState(false);
  return (
    <Pressable
      style={big ? st.act : st.rdel}
      accessibilityRole="button"
      onPress={() => {
        if (!sure) {
          setSure(true);
          setTimeout(() => setSure(false), 3000);
        } else onYes();
      }}>
      <Text style={[big ? st.actT : st.rdelT, sure && { color: C.o2 }]}>{sure ? `Tap again to ${label.toLowerCase()}` : label}</Text>
    </Pressable>
  );
}

// Your reply: Delete. Someone else's: Report (count only), plus Remove when it's your post; the post's owner sees the report count.
function ReplyRow({ pid, r, opOwn, onReport, flash }: { pid: string; r: Reply; opOwn: boolean; onReport: () => void; flash: (m: string) => void }) {
  const anon = r.mode === 'anon';
  const rep = !!reportedReplies[r.id];
  return (
    <View style={st.reply}>
      <Face anon={anon} seed={r.seed} name={r.name} size={34} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={st.meta}>
          <Text style={st.who} numberOfLines={1}>{anon ? r.alias : r.name}</Text>
          {anon ? <Text style={st.badge}> Anon </Text> : null}
          <Text style={st.tm}>· {ago(r.ts)}</Text>
        </View>
        <Text style={st.rtxt}>{r.text}</Text>
        {evIdIn(r.text) ? <LinkCard id={evIdIn(r.text)!} /> : null}
        <View style={st.racts}>
          {r.mine ? (
            <Sure label="Delete" onYes={() => { delReply(pid, r.id); flash('Reply deleted'); }} />
          ) : (
            <>
              {opOwn ? <Sure label="Remove" onYes={() => { delReply(pid, r.id); flash('Reply removed'); }} /> : null}
              <Pressable style={st.rdel} onPress={rep ? undefined : onReport} disabled={rep} accessibilityRole="button">
                <Text style={[st.rdelT, rep && { opacity: 0.6 }]}>{rep ? 'Reported' : 'Report'}</Text>
              </Pressable>
              {opOwn && r.reports ? <Text style={st.rflag}>⚑ {r.reports} report{r.reports > 1 ? 's' : ''}</Text> : null}
            </>
          )}
        </View>
      </View>
    </View>
  );
}

// Report a reply (web's reportReply()): quote + Report / Cancel.
function ReportReply({ r, onClose, onDone }: { r: Reply | null; onClose: () => void; onDone: () => void }) {
  return (
    <Modal visible={!!r} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.sheet} onPress={onClose}>
        <Pressable style={st.box} onPress={() => {}}>
          <Text style={st.sh}>Report reply?</Text>
          <Text style={st.sp}>It gets flagged for review. Whoever wrote it won't know it was you.</Text>
          <Text style={st.quote} numberOfLines={4}>{r?.text}</Text>
          <Pressable style={[st.pri, { alignItems: 'center' }]} onPress={onDone} accessibilityRole="button"><Text style={st.priT}>Report</Text></Pressable>
          <Pressable style={[st.ghost, { marginTop: 8, alignItems: 'center' }]} onPress={onClose} accessibilityRole="button"><Text style={st.ghostT}>Cancel</Text></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function Thread({ pid, onBack, onProfile, onReport }: { pid: string; onBack: () => void; onProfile: () => void; onReport: (p: Post) => void }) {
  useStore();
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [rr, setRr] = useState<Reply | null>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const listRef = useRef<FlatList<Reply>>(null);
  const noteT = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flash = (m: string) => {
    setNote(m);
    clearTimeout(noteT.current);
    noteT.current = setTimeout(() => setNote(''), 2500);
  };
  const p = store.posts.find((x) => x.id === pid);
  const list = store.replies[pid] || [];
  if (!p)
    return (
      <View style={{ flex: 1 }}>
        <Pressable style={st.back} onPress={onBack} accessibilityRole="button"><Text style={st.backT}>‹ Home</Text></Pressable>
        <Empty icon="🫥" title="Post not found" text="It may have been deleted." btn="Back to Home" onPress={onBack} />
      </View>
    );
  const anon = p.mode === 'anon';
  const n = p.replies || list.length;
  const send = (mode: 'anon' | 'named') => {
    const t = text.trim();
    if (!t) return input.current?.focus();
    if (mode === 'named' && !state.myName) return onProfile();
    const wait = replyWait();
    if (wait) return flash(`Easy there. You can reply again in ${wait}s.`);
    const alias = addReply(pid, mode, t);
    if (alias === null) return;
    setText('');
    flash(mode === 'anon' ? `Replied as ${alias}` : 'Replied');
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };
  const lk = !!liked[pid];
  const rep = !!reportedPosts[pid];
  const head = (
    <View>
      <View style={st.top}>
        <Pressable style={st.back} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back to Home"><Text style={st.backT}>‹ Home</Text></Pressable>
        <Text style={st.title}>Post</Text>
        <View style={{ width: 70 }} />
      </View>
      <View style={st.op}>
        <View style={st.opHead}>
          <Face anon={anon} seed={p.seed} name={p.name} size={46} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={st.who} numberOfLines={1}>{anon ? p.alias : p.name}</Text>
            <Text style={st.tm}>{anon ? 'Anon · ' : ''}{p.circle === 'community' ? 'Community' : 'Friends'} · {ago(p.ts)}</Text>
          </View>
        </View>
        {p.text ? <Text style={st.optxt}>{p.text}</Text> : null}
        {p.kind === 'idea' ? <IdeaBox p={p} /> : null}
        {p.event ? <EventChip id={p.event} /> : null}
        {!p.event && evIdIn(p.text) ? <LinkCard id={evIdIn(p.text)!} /> : null}
        <Text style={st.counts}>{p.likes} like{p.likes === 1 ? '' : 's'} · {n} repl{n === 1 ? 'y' : 'ies'}</Text>
        {/* Same actions as the post's Home card (web's opActs()). */}
        <View style={st.acts}>
          <Pressable style={st.act} onPress={() => likePost(pid)} accessibilityRole="button" accessibilityState={{ selected: lk }} accessibilityLabel={lk ? 'Unlike' : 'Like'}>
            <Text style={[st.heart, lk && { color: C.o2 }]}>{lk ? '♥' : '♡'}</Text>
            <Text style={[st.actT, lk && { color: C.o2 }]}>{lk ? 'Liked' : 'Like'}</Text>
          </Pressable>
          <Pressable style={st.act} onPress={() => input.current?.focus()} accessibilityRole="button" accessibilityLabel="Write a reply">
            <ReplyIcon color={C.mut} />
            <Text style={st.actT}>Reply</Text>
          </Pressable>
          {p.mine ? (
            <Sure big label="Delete" onYes={() => { delPost(pid); onBack(); }} />
          ) : (
            <Pressable style={st.act} onPress={rep ? undefined : () => onReport(p)} disabled={rep} accessibilityRole="button">
              <Text style={[st.actT, rep && { opacity: 0.6 }]}>{rep ? 'Reported' : 'Report'}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
  const myA = replyAlias[pid];
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ReportReply r={rr} onClose={() => setRr(null)} onDone={() => { if (rr) reportReply(pid, rr.id); setRr(null); flash('Reported. Thanks for keeping it kind.'); }} />
      <FlatList
        ref={listRef}
        data={list}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={head}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => <ReplyRow pid={pid} r={item} opOwn={!!p.mine} onReport={() => setRr(item)} flash={flash} />}
        ListEmptyComponent={<Text style={st.none}>No replies yet. Be the first.</Text>}
        contentContainerStyle={{ paddingBottom: 12 }}
      />
      <View style={st.comp}>
        <TextInput
          ref={input}
          style={st.ta}
          value={text}
          onChangeText={setText}
          placeholder="Write a reply"
          placeholderTextColor={C.mut}
          maxLength={MAX}
          multiline
          accessibilityLabel="Reply"
        />
        <View style={st.row}>
          <Text style={st.hint} numberOfLines={1}>{note || (myA ? `Anon replies here show as ${myA.alias}` : 'Anon replies get their own secret name')}</Text>
          {text.length > 240 ? <Text style={[st.cnt, text.length > 285 && { color: C.o2 }]}>{MAX - text.length} left</Text> : null}
          <Pressable style={st.ghost} onPress={() => send('anon')} accessibilityRole="button"><Text style={st.ghostT}>Anon</Text></Pressable>
          <Pressable style={st.pri} onPress={() => send('named')} accessibilityRole="button"><Text style={st.priT}>Me</Text></Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const st = themed(() => StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingTop: 8, paddingBottom: 6 },
  back: { minHeight: 44, minWidth: 70, paddingHorizontal: 8, justifyContent: 'center' },
  backT: { fontFamily: F[700], fontSize: 16, color: C.o2 },
  title: { fontFamily: F[800], fontSize: 18, color: C.ink },
  op: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  opHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  optxt: { fontFamily: F[400], fontSize: 19, lineHeight: 26, color: C.ink, marginTop: 10 },
  counts: { fontFamily: F[600], fontSize: 13, color: C.mut, marginTop: 10 },
  reply: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  who: { fontFamily: F[700], fontSize: 14, color: C.ink, flexShrink: 1 },
  badge: { fontFamily: F[600], fontSize: 12, color: C.o, backgroundColor: C.soft, borderRadius: 999, overflow: 'hidden' },
  tm: { fontFamily: F[400], fontSize: 13, color: C.mut },
  rtxt: { fontFamily: F[400], fontSize: 15, lineHeight: 21, color: C.ink, marginTop: 2 },
  racts: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  rflag: { fontFamily: F[700], fontSize: 12, color: C.o2 },
  acts: { flexDirection: 'row', gap: 2, marginTop: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: C.line, marginLeft: -10 },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 10 },
  heart: { fontSize: 18, color: C.mut },
  actT: { fontFamily: F[600], fontSize: 14, color: C.mut },
  cnt: { fontFamily: F[600], fontSize: 12, color: C.mut },
  sheet: { flex: 1, backgroundColor: C.dim, alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { backgroundColor: C.pane, borderRadius: R, padding: 22, width: '100%', maxWidth: 340 },
  sh: { fontSize: 20, fontFamily: F[800], color: C.ink, textAlign: 'center' },
  sp: { color: C.mut, fontFamily: F[400], fontSize: 14, marginTop: 4, marginBottom: 14, textAlign: 'center' },
  quote: { fontFamily: F[400], fontSize: 14, color: C.ink, backgroundColor: C.soft, borderRadius: 14, padding: 12, marginBottom: 14 },
  rdel: { alignSelf: 'flex-start', minHeight: 30, justifyContent: 'center', marginLeft: -2 },
  rdelT: { fontFamily: F[600], fontSize: 13, color: C.mut },
  none: { fontFamily: F[400], fontSize: 14, color: C.mut, textAlign: 'center', padding: 24 },
  comp: { borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.pane, padding: 10, gap: 6, borderRadius: R / 2 },
  ta: { minHeight: 40, maxHeight: 120, fontFamily: F[400], fontSize: 16, color: C.ink, paddingHorizontal: 6, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hint: { flex: 1, fontFamily: F[400], fontSize: 12, color: C.mut },
  ghost: { minHeight: 38, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.soft, justifyContent: 'center' },
  ghostT: { fontFamily: F[600], fontSize: 14, color: C.ink },
  pri: { minHeight: 38, paddingHorizontal: 16, borderRadius: 999, backgroundColor: C.o, justifyContent: 'center' },
  priT: { fontFamily: F[700], fontSize: 14, color: '#fff' },
}));
