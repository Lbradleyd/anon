import type { ComponentProps } from 'react';
import { Pressable, type GestureResponderEvent } from 'react-native';
import { thud, tick } from './haptics';

// Every button in the app (Bradley 2026-12-18: "feel traction when you use them"): a light haptic tap on press and a
// pressed state that shrinks a little, like web's button:active + buzz(). haptic="thud" for the big actions (send, post,
// like, RSVP, react, vote, +). flat = no tap feel and no shrink (sheet backdrops and the box that swallows their taps).
type Props = ComponentProps<typeof Pressable> & { haptic?: 'tick' | 'thud'; flat?: boolean };

// React 19: ref arrives as a normal prop and is passed straight through with ...p.
export function Tap({ haptic = 'tick', flat, onPress, style, disabled, ...p }: Props) {
  const press = onPress && !flat ? (e: GestureResponderEvent) => { (haptic === 'thud' ? thud : tick)(); onPress(e); } : onPress;
  return (
    <Pressable
      {...p}
      disabled={disabled}
      onPress={press}
      style={(s) => {
        const base = typeof style === 'function' ? style(s) : style;
        return flat || disabled || !s.pressed ? base : [base, { transform: [{ scale: 0.96 }], opacity: 0.92 }];
      }}
    />
  );
}
