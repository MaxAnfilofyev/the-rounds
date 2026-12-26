import React from 'react';
import type { GlossaryTerm } from '../types/rounds';

interface GlossaryTextProps {
  text: string;
  terms: GlossaryTerm[];
  onSelectTerm: (term: GlossaryTerm) => void;
}

/**
 * Lightly underlines matching clinical terms for 1-click root-word tooltips
 * and automatic logging into the player's passive Pocket Glossary.
 */
export const GlossaryText: React.FC<GlossaryTextProps> = ({
  text,
  terms,
  onSelectTerm,
}) => {
  if (!terms.length || !text) {
    return <>{text}</>;
  }

  const termMap = new Map<string, GlossaryTerm>();
  for (const t of terms) {
    termMap.set(t.term.toLowerCase(), t);
  }

  const escaped = terms
    .map((t) => t.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length);

  const regex = new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const match = termMap.get(part.toLowerCase());
        if (!match) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        return (
          <button
            key={idx}
            type="button"
            className="glossary-term-btn"
            onClick={() => onSelectTerm(match)}
            aria-label={`${part} — inspect medical root word`}
          >
            {part}
          </button>
        );
      })}
    </>
  );
};
