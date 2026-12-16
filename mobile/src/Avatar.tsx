import Svg, { Circle, Path, Rect, Ellipse } from 'react-native-svg';
import { HUES } from './theme';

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
