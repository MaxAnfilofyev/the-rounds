import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, ExternalLink, FlaskConical, X } from 'lucide-react';
import type { GlossaryTerm, TermMasteryEntry } from '../types/rounds';
import { getTermReferences } from '../data/medicalGlossary';

interface GlossaryTooltipPopoverProps {
  term: GlossaryTerm | null;
  termMastery?: TermMasteryEntry;
  isLoading?: boolean;
  onOpenScienceLab: (conceptId: string) => void;
  onDismiss: () => void;
}

/**
 * Renders the 3-depth medical term hint card via native popover="manual":
 * 1) Instant offline plain-English + root breakdown (or on-the-fly AI lookup)
 * 2) Direct jump to the anatomical plate & Dr. Noor science tutor (when linked)
 * 3) Curated external health reference links (Wikipedia, WebMD, Mayo Clinic,
 *    OpenEvidence, Grokipedia, MedlinePlus) — never iframed.
 */
export const GlossaryTooltipPopover: React.FC<GlossaryTooltipPopoverProps> = ({
  term,
  termMastery,
  isLoading = false,
  onOpenScienceLab,
  onDismiss,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const openDialogs =
    typeof document !== 'undefined'
      ? Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]'))
      : [];
  const portalTarget: HTMLElement | null =
    openDialogs.length > 0
      ? openDialogs[openDialogs.length - 1]
      : typeof document !== 'undefined'
        ? document.body
        : null;

  useEffect(() => {
    const el = cardRef.current as
      | (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void })
      | null;
    if (!el) return;

    const supportsPopover =
      typeof el.showPopover === 'function' && typeof el.hidePopover === 'function';

    if (term) {
      if (supportsPopover) {
        try {
          if (el.matches(':popover-open')) {
            el.hidePopover!();
          }
          el.showPopover!();
        } catch {
          // Graceful fallback to fixed positioning
        }
      }
    } else if (supportsPopover) {
      try {
        if (el.matches(':popover-open')) {
          el.hidePopover!();
        }
      } catch {
        // Ignore
      }
    }
  }, [term, portalTarget]);

  useEffect(() => {
    if (!term) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [term, onDismiss]);

  if (!term || !portalTarget) return null;

  const popoverAttrs = { popover: 'manual' } as Record<string, string>;
  const references = getTermReferences(term);
  const usedInClinic = (termMastery?.used_count ?? 0) > 0;

  return createPortal(
    <div
      ref={cardRef}
      className="term-popover-card"
      role="region"
      aria-label={`Medical hint for ${term.term}`}
      onClick={(e) => e.stopPropagation()}
      {...popoverAttrs}
    >
      <div className="term-popover-head">
        <div className="term-popover-title-wrap">
          <BookOpen size={14} color="#056854" aria-hidden="true" />
          <strong className="term-popover-title">{term.term}</strong>
        </div>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          aria-label="Dismiss medical hint"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss();
          }}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      {isLoading ? (
        <p className="term-popover-plain term-popover-loading">
          Looking up plain-English explanation…
        </p>
      ) : (
        <>
          <p className="term-popover-plain">{term.plain_english}</p>
          {term.roots && <div className="term-popover-roots">{term.roots}</div>}
        </>
      )}

      {term.concept_id && (
        <button
          type="button"
          className="btn btn--primary btn--sm term-popover-science-btn"
          onClick={(e) => {
            e.stopPropagation();
            const cid = term.concept_id!;
            onDismiss();
            onOpenScienceLab(cid);
          }}
        >
          <FlaskConical size={13} aria-hidden="true" />
          <span>Diagram &amp; Ask Dr. Noor →</span>
        </button>
      )}

      {references.length > 0 && (
        <div className="term-popover-refs">
          <span className="term-popover-refs-label">Learn more</span>
          <div className="term-popover-refs-list">
            {references.map((ref) => (
              <a
                key={ref.url}
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                className="term-ref-chip"
                onClick={(e) => e.stopPropagation()}
              >
                <span>{ref.label}</span>
                <ExternalLink size={10} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="term-popover-foot">
        {usedInClinic
          ? 'Used in clinic ✓ · Underline softly faded'
          : 'Underlines fade naturally as you use this term'}
      </div>
    </div>,
    portalTarget,
  );
};
