import React, { useContext, useMemo } from 'react';
import type { GlossaryTerm } from '../types/rounds';
import { buildUnifiedGlossary } from '../data/medicalGlossary';
import { GlossaryMasteryContext } from '../lib/glossaryMasteryContext';

interface GlossaryTextProps {
  text: string;
  terms?: GlossaryTerm[];
  onSelectTerm: (term: GlossaryTerm) => void;
}

const DEFAULT_GLOSSARY = buildUnifiedGlossary([]);

/**
 * Lightly underlines matching clinical & scientific terms anywhere in the UI
 * for 1-click plain-English + root-word hints. Underlines quietly fade once
 * Marina uses a term naturally in her own free-text messages.
 */
export const GlossaryText: React.FC<GlossaryTextProps> = ({
  text,
  terms,
  onSelectTerm,
}) => {
  const { fadedTerms } = useContext(GlossaryMasteryContext);
  const { lookupMap, matcherRegex } = useMemo(() => {
    if (!terms || terms.length === 0) return DEFAULT_GLOSSARY;
    return buildUnifiedGlossary(terms);
  }, [terms]);

  if (!text || !matcherRegex) {
    return <>{text}</>;
  }

  const parts = text.split(matcherRegex);

  return (
    <>
      {parts.map((part, idx) => {
        const match = lookupMap.get(part.toLowerCase());
        if (!match) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        const isFaded = fadedTerms.has(match.term.toLowerCase());
        return (
          <button
            key={idx}
            type="button"
            className={`glossary-term-btn${isFaded ? ' glossary-term-btn--faded' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSelectTerm(match);
            }}
            aria-label={`${part} — tap for plain-English meaning`}
          >
            {part}
          </button>
        );
      })}
    </>
  );
};
