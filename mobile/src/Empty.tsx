import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Tap } from '@/Tap';
import Svg, { Circle, Path } from 'react-native-svg';
import { C, F, themed } from './theme';

// Empty and error states, matching the web app's .estate block: icon tile, title, one line of help, optional button.
export function Empty({ icon, title, text, btn, onPress, err, outline }: { icon: ReactNode; title: string; text: string; btn?: string; onPress?: () => void; err?: boolean; outline?: boolean }) {
  return (
    <View style={st.wrap} accessibilityRole={err ? 'alert' : undefined}>
      <View style={[st.icon, err && { backgroundColor: 'rgba(225,29,46,0.14)' }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {typeof icon === 'string' ? <Text style={{ fontSize: 30 }}>{icon}</Text> : icon}
      </View>
      <Text style={st.h}>{title}</Text>
      <Text style={st.p}>{text}</Text>
      {btn && onPress ? (
        <Tap style={outline ? st.out : st.pri} onPress={onPress} accessibilityRole="button">
          <Text style={outline ? st.outT : st.priT}>{btn}</Text>
        </Tap>
      ) : null}
    </View>
  );
}

// Person-plus icon for the round Invite button in the chat header (same path as web).
export function InviteIcon({ size = 18, color = C.ink }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={9} cy={8} r={4} />
      <Path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M19 8v6M16 11h6" />
    </Svg>
  );
}

const st = themed(() => StyleSheet.create({
  wrap: { alignSelf: 'center', alignItems: 'center', maxWidth: 320, paddingVertical: 32, paddingHorizontal: 12, gap: 8 },
  icon: { width: 64, height: 64, borderRadius: 20, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  h: { fontFamily: F[800], fontSize: 18, color: C.ink, textAlign: 'center' },
  p: { fontFamily: F[400], fontSize: 14, color: C.mut, textAlign: 'center', lineHeight: 20 },
  pri: { marginTop: 6, backgroundColor: C.o, borderRadius: 999, minHeight: 44, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  priT: { color: '#fff', fontFamily: F[700], fontSize: 16 },
  out: { marginTop: 6, borderWidth: 2, borderColor: C.o, borderRadius: 999, minHeight: 44, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  outT: { color: C.o, fontFamily: F[700], fontSize: 16 },
}));
