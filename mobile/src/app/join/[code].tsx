import { useEffect } from 'react';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { store } from '@/data';
import { openCode, state } from '@/useStore';

// Deep link anon://join/<code> (the iOS share sheet's invite): opens that chat's join card with the
// "You're invited" banner, or the chat itself if you're already in it.
export default function JoinLink() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const out = !state.user;
  useEffect(() => {
    if (out) return;
    const id = openCode(code || '');
    if (!id) return void router.replace('/');
    router.replace({ pathname: '/chat/[id]', params: store.mine[id] ? { id } : { id, invited: '1' } });
  }, [code, out]);
  // Logged out: only the login shows; the invite opens right after sign-in.
  if (out) return <Redirect href={{ pathname: '/login', params: { next: `/join/${code}` } }} />;
  return null;
}
