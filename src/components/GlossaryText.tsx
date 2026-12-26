import React, { useMemo } from 'react';
import type { GlossaryTerm } from '../types/rounds';
import { buildUnifiedGlossary } from '../data/medicalGlossary';

interface GlossaryTextProps {
  text: string;
  terms?: GlossaryTerm[];
  onSelectTerm: (term: GlossaryTerm) => void;
}

const DEFAULT_GLOSSARY = buildUnifiedGlossary([]);

/**
 * Lightly underlines matching clinical & scientific terms anywhere in the UI
 * for 1-click plain-English + root-word hints and automatic Pocket Glossary logging.
 */
export const GlossaryText: React.FC<GlossaryTextProps> = ({
  text,
  terms,
  onSelectTerm,
}) => {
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
        return (
          <button
            key={idx}
            type="button"
            className="glossary-term-btn"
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
