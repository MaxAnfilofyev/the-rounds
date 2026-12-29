import { createContext } from 'react';
import type { ConceptDomain } from '../types/rounds';
import type { ScienceTutorMessage } from './scienceTutorEngine';

interface DynamicPromptChip {
  id: string;
  label: string;
  question: string;
  domain: ConceptDomain;
}

interface Thread {
  messages: ScienceTutorMessage[];
  draft: string;
  activeDomain: 'all' | ConceptDomain;
  dynamicSuggestions: DynamicPromptChip[] | null;
  latestDepthBadge: NonNullable<ScienceTutorMessage['depthBadge']>;
  focus: string | null;
  isThinking: boolean;
}

function empty(): Thread {
  return { messages: [], draft: '', activeDomain: 'all', dynamicSuggestions: null,
    latestDepthBadge: 'Intuition', focus: null, isThinking: false };
}

function createSession(key: string) {
  let thread = empty();
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (Array.isArray(saved?.messages) && typeof saved.draft === 'string') {
      thread = { ...thread, ...saved, isThinking: false };
    }
  } catch { /* Keep an in-memory session when storage is unavailable. */ }
  const listeners = new Set<() => void>();
  function update(change: Partial<Thread>) {
    thread = { ...thread, ...change };
    try {
      localStorage.setItem(key, JSON.stringify({ ...thread, isThinking: false }));
    } catch { /* Switching panels still works without persistent storage. */ }
    listeners.forEach(notify => notify());
  }
  return {
    read: () => thread,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => { listeners.delete(notify); };
    },
    setMessages: (next: Thread['messages'] | ((prev: Thread['messages']) => Thread['messages'])) =>
      update({ messages: typeof next === 'function' ? next(thread.messages) : next }),
    setDraft: (draft: string) => update({ draft }),
    setIsThinking: (isThinking: boolean) => update({ isThinking }),
    setActiveDomain: (activeDomain: Thread['activeDomain']) => update({ activeDomain }),
    setDynamicSuggestions: (dynamicSuggestions: Thread['dynamicSuggestions']) => update({ dynamicSuggestions }),
    setLatestDepthBadge: (latestDepthBadge: Thread['latestDepthBadge']) => update({ latestDepthBadge }),
    setFocus: (focus: string) => update({ focus }),
  };
}

type Session = ReturnType<typeof createSession>;
export const ScienceSession = createContext<Session | null>(null);
const sessions = new Map<string, Session>();
export function scienceSession(caseId: string, uid?: string) {
  const key = 'rounds.noor.v1.' + (uid ?? 'guest') + '.' + caseId;
  if (!sessions.has(key)) sessions.set(key, createSession(key));
  return sessions.get(key)!;
}
