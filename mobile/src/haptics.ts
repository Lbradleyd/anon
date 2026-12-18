import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// Light taps you can feel (Bradley 2026-12-18: "haptics that let them feel the app"). Web's buzz() is navigator.vibrate.
// tick = moving between days / views; thud = a firmer tap for bigger actions.
export const tick = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };
export const thud = () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
