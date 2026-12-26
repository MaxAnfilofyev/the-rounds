import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, X } from 'lucide-react';
import type { GlossaryTerm } from '../types/rounds';

interface GlossaryTooltipPopoverProps {
  term: GlossaryTerm | null;
  onDismiss: () => void;
}

/**
 * Renders the 1-click medical term hint card via native popover="manual".
 * When a modal <dialog> is open via showModal(), everything outside that <dialog>
 * is marked inert by the browser—so we portal directly into the active modal
 * <dialog> (when present) AND promote with showPopover() so the hint card is both
 * visually above the modal AND fully interactive to dismiss without closing the modal.
 */
export const GlossaryTooltipPopover: React.FC<GlossaryTooltipPopoverProps> = ({
  term,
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
      <p className="term-popover-plain">{term.plain_english}</p>
      <div className="term-popover-roots">{term.roots}</div>
      <div className="term-popover-foot">Saved to Pocket Glossary</div>
    </div>,
    portalTarget,
  );
};
