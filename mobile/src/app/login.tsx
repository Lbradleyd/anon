import { useEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { Tap } from '@/Tap';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, R, F, themed } from '@/theme';
import { login, state } from '@/useStore';

// Phone login, same steps as the web gate: intro (what Anon is + the three pages) → number → 6-digit code → first name → Home.
// Preview build: no SMS yet, so the code shows on screen; wrong codes (5 tries), the 30 s resend timer and Resend code behave like the real thing will.
const digits = (v: string) => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
const fmtPh = (d: string) =>
  d.length < 4 ? d : d.length < 7 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 10)}`;

const TRIES = 5;
const RESEND_S = 30;
const newCode = () => String(Math.floor(100000 + Math.random() * 900000));
const PAGES: [string, string, string][] = [
  ['💬', 'Chats', 'Group chats where everyone gets an alias'],
  ['👥', 'Friends', 'Posts from people you added, as Anon or as you'],
  ['🌐', 'Community', 'Friends of friends and people near you'],
  ['📅', 'Calendar', "Plans, events and who's away"],
];

export default function Login() {
  const ins = useSafeAreaInsets();
  // next: where to go after sign-in (e.g. an invite deep link opened while logged out)
  const { next: after } = useLocalSearchParams<{ next?: string }>();
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [sent, setSent] = useState('');
  const [tries, setTries] = useState(0);
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [ok, setOk] = useState('');
  // Wrong code: red border + a quick shake, like web's .code.bad.
  const [bad, setBad] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;
  const doShake = () => {
    setBad(true);
    shake.setValue(0);
    Animated.sequence([-6, 6, -3, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 70, useNativeDriver: true }))).start();
  };
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  const locked = tries >= TRIES;
  useEffect(() => {
    if (step !== 2) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [step]);
  const sendCode = () => {
    setSent(newCode());
    setTries(0);
    setCode('');
    setUntil(Date.now() + RESEND_S * 1000);
    setNow(Date.now());
  };
  const verify = (c: string) => {
    setOk('');
    if (locked) return;
    if (c.length !== 6) return setErr('Enter all 6 digits');
    if (c === sent) {
      setErr('');
      return setStep(3);
    }
    const t = tries + 1;
    setTries(t);
    doShake();
    setCode('');
    if (t >= TRIES) {
      setUntil(0);
      setErr('Too many tries. Send a new code.');
    } else setErr(`That code isn't right. ${TRIES - t} ${TRIES - t === 1 ? 'try' : 'tries'} left.`);
  };
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState(state.myName);
  const [err, setErr] = useState('');

  const next = () => {
    if (step === 0) return setStep(1);
    if (step === 2) return verify(code);
    setErr('');
    if (step === 1) {
      if (phone.length !== 10) return setErr('Enter a 10-digit number');
      sendCode();
      setOk('');
      setStep(2);
    } else {
      const n = name.trim();
      if (!n) return setErr('Add a name');
      login(phone, n);
      router.replace((after as any) || '/');
    }
  };

  const copy = {
    0: ['Say what you really think', 'Anon is a group chat for your friends where anyone can post without a name.', 'Continue with phone'],
    1: ['Log in with your phone', 'We text you a 6-digit code. Your number is never shown in chats.', 'Send code'],
    2: ['Enter your code', `Sent to +1 ${fmtPh(phone)}`, 'Verify'],
    3: ['What do friends call you?', 'Shown only when you tap Send as me. Anon messages never use it.', 'Start using Anon'],
  }[step];

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[st.wrap, { paddingTop: ins.top + 24, paddingBottom: ins.bottom + 16 }]}>
      <View style={st.box}>
        <Text style={st.brand}>anon</Text>
        <Text style={st.h}>{copy[0]}</Text>
        <Text style={st.p}>{copy[1]}</Text>
        {step === 0 && (
          <View style={{ gap: 8 }}>
            {!!after && (
              <Text style={st.inv}>
                You're invited to a chat. <Text style={{ color: C.mut }}>Log in and it opens next.</Text>
              </Text>
            )}
            {PAGES.map(([ic, t, d]) => (
              <View key={t} style={st.row}>
                <Text style={st.ic}>{ic}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={st.rowT}>{t}</Text>
                  <Text style={st.rowD}>{d}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
        {step === 1 && (
          <View style={st.ph}>
            <View style={st.cc}>
              <Text style={st.ccT}>+1</Text>
            </View>
            <TextInput
              style={[st.in, { flex: 1 }]}
              value={fmtPh(phone)}
              onChangeText={(v) => setPhone(digits(v).slice(0, 10))}
              placeholder="(801) 555-0123"
              placeholderTextColor={C.mut}
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              autoFocus
              onSubmitEditing={next}
              accessibilityLabel="Phone number"
            />
          </View>
        )}
        {step === 2 && (
          <Animated.View style={{ transform: [{ translateX: shake }] }}>
          <TextInput
            style={[st.in, st.code, bad && { borderColor: C.o2 }, locked && { opacity: 0.45 }]}
            value={code}
            editable={!locked}
            onChangeText={(v) => {
              const c = v.replace(/\D/g, '').slice(0, 6);
              setCode(c);
              setErr('');
              setBad(false);
              if (c.length === 6) verify(c);
            }}
            placeholder="••••••"
            placeholderTextColor={C.mut}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoFocus
            onSubmitEditing={next}
            accessibilityLabel="6-digit code"
          />
          </Animated.View>
        )}
        {step === 3 && (
          <TextInput
            style={st.in}
            value={name}
            onChangeText={setName}
            maxLength={24}
            placeholder="First name"
            placeholderTextColor={C.mut}
            autoFocus
            onSubmitEditing={next}
            accessibilityLabel="Your name"
          />
        )}
        {!!err && (
          <Text style={st.err} accessibilityRole="alert">
            {err}
          </Text>
        )}
        {!!ok && <Text style={st.ok}>{ok}</Text>}
        <Tap style={[st.pri, step === 2 && locked && { opacity: 0.4 }]} disabled={step === 2 && locked} onPress={next}>
          <Text style={st.priT}>{copy[2]}</Text>
        </Tap>
        {step === 2 &&
          (left > 0 ? (
            <Text style={st.wait}>Resend code in 0:{String(left).padStart(2, '0')}</Text>
          ) : (
            <Tap
              onPress={() => {
                sendCode();
                setErr('');
                setBad(false);
                setOk(`New code sent to ${fmtPh(phone)}`);
              }}>
              <Text style={st.link}>Resend code</Text>
            </Tap>
          ))}
        {step === 2 && (
          <Tap onPress={() => { setCode(''); setErr(''); setOk(''); setBad(false); setStep(1); }}>
            <Text style={st.link}>Change number</Text>
          </Tap>
        )}
        {step === 1 && (
          <Tap onPress={() => { setErr(''); setStep(0); }}>
            <Text style={st.link}>Back</Text>
          </Tap>
        )}
        {step === 0 && <Text style={st.demo}>Anon messages never carry your name. Your number stays private.</Text>}
        {step === 1 && <Text style={st.demo}>Preview build: no text is sent yet. Your code shows on the next screen.</Text>}
        {step === 2 && (
          <Text style={st.demo}>
            Preview build: no text is sent. Your code is <Text style={{ fontFamily: F[800], color: C.ink }}>{sent}</Text>.
          </Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

// Same sizes as web's .gate: no card, 46px brand, 26px title, 2px inputs on the pane color, plain footer text.
const st = themed(() => StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 16, justifyContent: 'center' },
  box: { width: '100%', maxWidth: 380, alignSelf: 'center', gap: 10 },
  brand: { fontSize: 46, lineHeight: 50, fontFamily: F[800], color: C.o, letterSpacing: -0.9, textAlign: 'center' },
  h: { fontSize: 26, fontFamily: F[800], color: C.ink, textAlign: 'center', marginTop: 8 },
  p: { fontFamily: F[400], fontSize: 14, color: C.mut, textAlign: 'center', marginBottom: 6 },
  ph: { flexDirection: 'row', gap: 8 },
  cc: { justifyContent: 'center', paddingHorizontal: 14, borderWidth: 2, borderColor: C.line, borderRadius: 14, backgroundColor: C.pane },
  ccT: { fontSize: 16, fontFamily: F[600], color: C.ink },
  in: { borderWidth: 2, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, fontFamily: F[400], fontSize: 16, color: C.ink, backgroundColor: C.pane },
  code: { textAlign: 'center', letterSpacing: 10, fontSize: 22, fontFamily: F[600] },
  ok: { color: C.mut, fontFamily: F[400], fontSize: 13, textAlign: 'center' },
  wait: { color: C.mut, fontFamily: F[400], fontSize: 13, textAlign: 'center', paddingVertical: 8 },
  inv: { fontFamily: F[600], fontSize: 14, color: C.ink, backgroundColor: C.soft, borderRadius: 14, padding: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.soft, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12 },
  ic: { fontSize: 22, width: 36, height: 36, lineHeight: 36, textAlign: 'center', borderRadius: 12, overflow: 'hidden', backgroundColor: C.pane },
  rowT: { fontFamily: F[700], fontSize: 15, color: C.ink },
  rowD: { fontFamily: F[400], fontSize: 13, color: C.mut },
  err: { color: C.o2, fontFamily: F[600], fontSize: 13, textAlign: 'center' },
  pri: { backgroundColor: C.o, borderRadius: 999, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  priT: { color: '#fff', fontFamily: F[600], fontSize: 16 },
  link: { color: C.o, fontFamily: F[600], fontSize: 13, textAlign: 'center', paddingVertical: 8, paddingHorizontal: 6, alignSelf: 'center' },
  demo: { fontFamily: F[400], fontSize: 12, color: C.mut, textAlign: 'center', marginTop: 6 },
}));
