import { useEffect } from 'react';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { openEvent, state } from '@/useStore';

// Deep link anon://event/<id> (an event's Share link): opens that event on the Calendar page.
// Logged out: only the login shows; the event opens right after sign-in.
export default function EventLink() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const out = !state.user;
  useEffect(() => {
    if (out) return;
    if (id) openEvent(id);
    router.replace('/');
  }, [id, out]);
  if (out) return <Redirect href={{ pathname: '/login', params: { next: `/event/${id}` } }} />;
  return null;
}
