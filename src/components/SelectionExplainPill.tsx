import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles } from 'lucide-react';

interface SelectionExplainPillProps {
  onExplainSelection: (selectedText: string, contextSnippet: string) => void;
}

interface PillState {
  text: string;
  contextSnippet: string;
  top: number;
  left: number;
}

function isIgnoredElement(node: Node | null): boolean {
  if (!node) return true;
  const el = node instanceof Element ? node : node.parentElement;
  if (!el) return true;
  return Boolean(
    el.closest('input, textarea, select, [contenteditable="true"], .term-popover-card, .selection-explain-pill'),
  );
}

/**
 * Floats a quiet "Explain '<word>'" pill whenever Marina highlights any word or
 * short phrase anywhere in the app (including inside open modals), so she can
 * look up anything on the fly—not only pre-underlined terms.
 */
export const SelectionExplainPill: React.FC<SelectionExplainPillProps> = ({
  onExplainSelection,
}) => {
  const [pill, setPill] = useState<PillState | null>(null);
  const pillRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let debounceTimer: number | null = null;

    const updateFromSelection = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setPill(null);
        return;
      }

      const raw = sel.toString().replace(/\s+/g, ' ').trim();
      const wordCount = raw ? raw.split(' ').length : 0;
      if (raw.length < 2 || raw.length > 60 || wordCount > 6) {
        setPill(null);
        return;
      }

      const range = sel.getRangeAt(0);
      if (
        isIgnoredElement(range.startContainer) ||
        isIgnoredElement(range.endContainer)
      ) {
        setPill(null);
        return;
      }

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setPill(null);
        return;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const clampedLeft = Math.min(Math.max(rect.left + rect.width / 2, 92), vw - 92);
      const preferAbove = rect.top > 56;
      const clampedTop = preferAbove
        ? Math.max(10, rect.top - 42)
        : Math.min(vh - 54, rect.bottom + 8);

      const containerText = (range.startContainer.textContent ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 200);

      setPill({
        text: raw,
        contextSnippet: containerText,
        top: clampedTop,
        left: clampedLeft,
      });
    };

    const scheduleCheck = () => {
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(updateFromSelection, 90);
    };

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('.selection-explain-pill')) return;
      setPill(null);
    };

    document.addEventListener('mouseup', scheduleCheck);
    document.addEventListener('keyup', scheduleCheck);
    document.addEventListener('selectionchange', scheduleCheck);
    document.addEventListener('mousedown', onMouseDown);

    return () => {
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      document.removeEventListener('mouseup', scheduleCheck);
      document.removeEventListener('keyup', scheduleCheck);
      document.removeEventListener('selectionchange', scheduleCheck);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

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
    const el = pillRef.current as
      | (HTMLButtonElement & { showPopover?: () => void; hidePopover?: () => void })
      | null;
    if (!el) return;
    const supportsPopover =
      typeof el.showPopover === 'function' && typeof el.hidePopover === 'function';
    if (!supportsPopover) return;
    try {
      if (pill) {
        if (!el.matches(':popover-open')) el.showPopover!();
      } else if (el.matches(':popover-open')) {
        el.hidePopover!();
      }
    } catch {
      // Graceful fallback to fixed positioning
    }
  }, [pill, portalTarget]);

  if (!pill || !portalTarget) return null;

  const displayLabel =
    pill.text.length > 22 ? `${pill.text.slice(0, 21)}…` : pill.text;
  const popoverAttrs = { popover: 'manual' } as Record<string, string>;

  return createPortal(
    <button
      ref={pillRef}
      type="button"
      className="selection-explain-pill"
      style={{
        insetBlockStart: `${Math.round(pill.top)}px`,
        insetInlineStart: `${Math.round(pill.left)}px`,
      }}
      onMouseDown={(e) => {
        // Keep selection intact until click fires
        e.preventDefault();
        e.stopPropagation();
      }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const { text, contextSnippet } = pill;
        setPill(null);
        window.getSelection()?.removeAllRanges();
        onExplainSelection(text, contextSnippet);
      }}
      aria-label={`Explain "${pill.text}"`}
      {...popoverAttrs}
    >
      <Sparkles size={12} aria-hidden="true" />
      <span>Explain &ldquo;{displayLabel}&rdquo;</span>
    </button>,
    portalTarget,
  );
};
