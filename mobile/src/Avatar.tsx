import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { C, F, HUES } from './theme';

// Same seeded face as the web app: seed picks color, eye style, mouth and eye offset.
export function Avatar({ seed, size = 34 }: { seed: number; size?: number }) {
  const c = HUES[seed % HUES.length];
  const e = (seed >> 3) % 3;
  const m = (seed >> 5) % 3;
  const ex = ((seed >> 7) % 3) - 1;
  const k = '#1b1210';
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" style={{ flexShrink: 0, width: size, height: size }}>
      <Circle cx={20} cy={20} r={20} fill={c} />
      <Circle cx={31} cy={9} r={7} fill="#fff" opacity={0.18} />
      {e === 0 && (
        <>
          <Circle cx={14 + ex} cy={17} r={2.6} fill={k} />
          <Circle cx={26 + ex} cy={17} r={2.6} fill={k} />
        </>
      )}
      {e === 1 && (
        <>
          <Rect x={10 + ex} y={14} width={8} height={5} rx={2.5} fill={k} />
          <Rect x={22 + ex} y={14} width={8} height={5} rx={2.5} fill={k} />
          <Rect x={18 + ex} y={15.5} width={4} height={1.6} fill={k} />
        </>
      )}
      {e === 2 && (
        <Path d={`M${11 + ex} 18q3-4 6 0M${23 + ex} 18q3-4 6 0`} stroke={k} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      )}
      {m === 0 && <Path d="M14 25q6 6 12 0" stroke={k} strokeWidth={2.2} fill="none" strokeLinecap="round" />}
      {m === 1 && <Ellipse cx={20} cy={27} rx={3} ry={2.4} fill={k} />}
      {m === 2 && <Path d="M15 26h10" stroke={k} strokeWidth={2.2} strokeLinecap="round" />}
    </Svg>
  );
}

// Named face: the person's initial on the red gradient (web's .nav: linear-gradient(135deg, --o, --pk)),
// so white text keeps its contrast on both light and dark.
export function NameAv({ name, size = 42 }: { name?: string; size?: number }) {
  // Per-instance gradient id (a shared id let one avatar's gradient vanish when another unmounted) + solid red fallback.
  const id = 'nav' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.o, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 10 10" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={C.o} />
            <Stop offset="1" stopColor={C.pk} />
          </LinearGradient>
        </Defs>
        <Rect width="10" height="10" fill={`url(#${id})`} />
      </Svg>
      <Text style={{ color: '#fff', fontFamily: F[800], fontSize: Math.round(size * 0.4) }}>{(name || '?').trim()[0].toUpperCase()}</Text>
    </View>
  );
}

// Reply count icon on Home posts: outline speech bubble, same path as web's .ric and the Messages tab.
export function ReplyIcon({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round">
      <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" />
    </Svg>
  );
}
