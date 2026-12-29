import { createContext } from 'react';
import type { TermMasteryEntry } from '../types/rounds';

export interface GlossaryMasteryContextValue {
  familiar?: Set<string>;
  fadedTerms: Set<string>;
  termMastery: Record<string, TermMasteryEntry>;
}

export const GlossaryMasteryContext = createContext<GlossaryMasteryContextValue>({
  fadedTerms: new Set<string>(),
  termMastery: {},
});
