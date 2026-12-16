import { useEffect, useReducer } from 'react';
import { store, rid, roll, type Chat, type Msg } from './data';

// Minimal pub/sub so every screen re-renders when the in-memory store changes.
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function useStore() {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    subs.add(bump);
    return () => void subs.delete(bump);
  }, []);
  return store;
}

export type User = { phone: string; name: string; since: number };
// UI-only login (no SMS yet). Kept in memory; the name feeds "Send as me".
export const state: { test: boolean; myName: string; user: User | null } = { test: false, myName: 'Bradley', user: null };

export function login(phone: string, name: string) {
  state.user = { phone: '+1' + phone, name, since: Date.now() };
  state.myName = name;
  emit();
}

export function setName(name: string) {
  if (state.user) state.user.name = name;
  state.myName = name;
  emit();
}

export function logout() {
  state.user = null;
  emit();
}

export function setTest(v: boolean) {
  state.test = v;
  emit();
}

export function createChat(name: string) {
  const id = rid(8);
  const r = roll();
  const c: Chat = { id, name, members: 1, createdAt: Date.now() };
  store.chats[id] = c;
  store.mine[id] = { mid: rid(12), ...r };
  store.msgs[id] = [];
  emit();
  return id;
}

export function send(id: string, mode: 'anon' | 'named', text: string) {
  const me = store.mine[id];
  const ts = Date.now();
  // anon carries only the per-chat alias; named carries only the name. Never both.
  const m: Msg =
    mode === 'anon'
      ? { id: rid(10), type: 'text', mode, text, ts, aid: me.mid, alias: me.alias, seed: me.seed }
      : { id: rid(10), type: 'text', mode, text, ts, name: state.myName, mine: true };
  store.msgs[id] = [...(store.msgs[id] || []), m];
  Object.assign(store.chats[id], { lastText: text.slice(0, 80), lastWho: mode === 'anon' ? me.alias : state.myName, lastTs: ts });
  emit();
}
