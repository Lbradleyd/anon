import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, R, F } from '@/theme';
import { login, state } from '@/useStore';

// Phone login, same three steps as the web gate: number → 6-digit code → first name. UI only.
const digits = (v: string) => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
const fmtPh = (d: string) =>
  d.length < 4 ? d : d.length < 7 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 10)}`;

export default function Login() {
  const ins = useSafeAreaInsets();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState(state.myName);
  const [err, setErr] = useState('');

  const next = () => {
    setErr('');
    if (step === 1) {
      if (phone.length !== 10) return setErr('Enter a 10-digit number');
      setStep(2);
    } else if (step === 2) {
      if (code.length !== 6) return setErr('Enter all 6 digits');
      setStep(3);
    } else {
      const n = name.trim();
      if (!n) return setErr('Add a name');
      login(phone, n);
      router.replace('/');
    }
  };

  const copy = {
    1: ['Log in with your phone', 'We text you a code. Your number is never shown in chats.', 'Send code'],
    2: ['Enter your code', `Sent to ${fmtPh(phone)}`, 'Verify'],
    3: ['What do friends call you?', 'Shown only when you tap Send as me. Anon messages never use it.', 'Start chatting'],
  }[step];

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[st.wrap, { paddingTop: ins.top + 40 }]}>
      <View style={st.box}>
        <Text style={st.brand}>anon</Text>
        <Text style={st.h}>{copy[0]}</Text>
        <Text style={st.p}>{copy[1]}</Text>
        {step === 1 && (
          <View style={st.ph}>
            <Text style={st.cc}>+1</Text>
            <TextInput
              style={st.phIn}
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
          <TextInput
            style={[st.in, st.code]}
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            placeholder="••••••"
            placeholderTextColor={C.mut}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoFocus
            onSubmitEditing={next}
            accessibilityLabel="6-digit code"
          />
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
        {!!err && <Text style={st.err}>{err}</Text>}
        <Pressable style={st.pri} onPress={next}>
          <Text style={st.priT}>{copy[2]}</Text>
        </Pressable>
        {step === 2 && (
          <Pressable onPress={() => { setCode(''); setStep(1); }}>
            <Text style={st.link}>Change number</Text>
          </Pressable>
        )}
        {step === 1 && <Text style={st.demo}>Preview build: no text is sent yet. Any 6-digit code works.</Text>}
      </View>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 20 },
  box: { backgroundColor: C.pane, borderRadius: R, padding: 24, gap: 12, borderWidth: 1, borderColor: C.line },
  brand: { fontSize: 28, fontFamily: F[800], color: C.o, letterSpacing: -1, textAlign: 'center' },
  h: { fontSize: 22, fontFamily: F[800], color: C.ink, textAlign: 'center' },
  p: { fontFamily: F[400], fontSize: 14, color: C.mut, textAlign: 'center', marginBottom: 4 },
  ph: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, backgroundColor: C.bg },
  cc: { fontSize: 17, fontFamily: F[700], color: C.ink, marginRight: 8 },
  phIn: { flex: 1, fontFamily: F[400], fontSize: 17, paddingVertical: 14, color: C.ink },
  in: { borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 14, fontFamily: F[400], fontSize: 17, color: C.ink, backgroundColor: C.bg },
  code: { textAlign: 'center', letterSpacing: 10, fontSize: 22, fontFamily: F[700] },
  err: { color: C.pk, fontFamily: F[400], fontSize: 13, textAlign: 'center' },
  pri: { backgroundColor: C.o, borderRadius: 999, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  priT: { color: '#fff', fontFamily: F[800], fontSize: 16 },
  link: { color: C.o, fontFamily: F[700], textAlign: 'center', paddingVertical: 4, alignSelf: 'center' },
  demo: { fontFamily: F[400], fontSize: 12, color: C.mut, textAlign: 'center', backgroundColor: C.soft, borderRadius: 12, padding: 10 },
});
