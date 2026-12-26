import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  MessageSquare,
  NotebookPen,
  Stethoscope,
  TrendingUp,
  X,
} from 'lucide-react';
import type { MobilePaneId } from './MobileNavBar';

export const WALKTHROUGH_STORAGE_KEY = 'the_rounds_walkthrough_v1';
const RETURN_PROMPT_MS = 7 * 24 * 60 * 60 * 1000;

export interface WalkthroughPrefs {
  dismissed: boolean;
  lastSeenAt: number;
}

export function loadWalkthroughPrefs(): WalkthroughPrefs | null {
  try {
    const raw = window.localStorage.getItem(WALKTHROUGH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WalkthroughPrefs>;
    return {
      dismissed: Boolean(parsed.dismissed),
      lastSeenAt: typeof parsed.lastSeenAt === 'number' ? parsed.lastSeenAt : 0,
    };
  } catch {
    return null;
  }
}

export function saveWalkthroughPrefs(prefs: WalkthroughPrefs): void {
  try {
    window.localStorage.setItem(WALKTHROUGH_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function shouldAutoOpenWalkthrough(): boolean {
  const prefs = loadWalkthroughPrefs();
  if (!prefs) return true;
  if (prefs.dismissed) return false;
  return Date.now() - prefs.lastSeenAt > RETURN_PROMPT_MS;
}

interface SpotlightStep {
  selector: string;
  mobilePane?: MobilePaneId;
  kicker: string;
  title: string;
  body: string;
  tip: string;
  preferredSide: 'right' | 'left' | 'top' | 'bottom';
  icon: React.ReactNode;
  accent: 'jade' | 'ochre';
}

const SPOTLIGHT_STEPS: SpotlightStep[] = [
  {
    selector: '.pane-slot--talk',
    mobilePane: 'talk',
    kicker: 'Step 1 of 5 · Left Panel',
    title: 'Communications & Team',
    body: 'Warm ochre pills are the Patient & Family in the room (like Leo and his mom Elena). Calm jade pills are your Care Team & Advisors (Dr. Chen for clinical coaching, Dr. Noor for science deep-dives).',
    tip: 'Dr. Chen and Dr. Noor never cost simulated time. Selecting Dr. Noor opens diagrams & labs beside your chat.',
    preferredSide: 'right',
    icon: <MessageSquare size={18} aria-hidden="true" />,
    accent: 'ochre',
  },
  {
    selector: '.pane-slot--room',
    mobilePane: 'room',
    kicker: 'Step 2 of 5 · Center Panel',
    title: 'Active View & Bedside Room',
    body: 'See everyone in the room at the top, inspect the patient photo closely, and describe what you notice—type or tap any microphone icon to dictate.',
    tip: 'Hints stay tucked behind "Ask Dr. Chen what to look for" so you can practice observing first.',
    preferredSide: 'right',
    icon: <Compass size={18} aria-hidden="true" />,
    accent: 'jade',
  },
  {
    selector: '.bottom-dock-stack',
    mobilePane: 'room',
    kicker: 'Step 3 of 5 · Bottom Tray',
    title: 'Bedside Exam Tools',
    body: 'Pick Ear Scope, Stethoscope, Thermometer, Vitals, or Head/Neck Check to examine the patient directly. Findings start unlabelled so you can form your own impression.',
    tip: 'Tap "Ask Dr. Chen to interpret" anytime you want attending guidance.',
    preferredSide: 'top',
    icon: <Stethoscope size={18} aria-hidden="true" />,
    accent: 'jade',
  },
  {
    selector: '.pane-slot--notes',
    mobilePane: 'notes',
    kicker: 'Step 4 of 5 · Right Panel',
    title: 'Living Case Notes & Term Lookup',
    body: 'Save key clues, list competing possibilities, record how you will test or rule them out, and submit your Action Plan when ready. Tap any underlined term—or highlight any word—for a plain-English hint.',
    tip: 'Click a chat bubble or highlight a phrase to distill it straight into Case Notes.',
    preferredSide: 'left',
    icon: <NotebookPen size={18} aria-hidden="true" />,
    accent: 'jade',
  },
  {
    selector: '.top-strip',
    mobilePane: 'room',
    kicker: 'Step 5 of 5 · Top Bar',
    title: 'Cases, Progress & Reopening Guide',
    body: 'Switch or replay missions here (keeping all the skills you have learned!), open the Rounds Map & Skill Tree, configure AI, or reopen this Guide anytime.',
    tip: 'Each new case adds one gentle new challenge at a time—not everything at once.',
    preferredSide: 'bottom',
    icon: <TrendingUp size={18} aria-hidden="true" />,
    accent: 'ochre',
  },
];

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface WalkthroughModalProps {
  open: boolean;
  onClose: (dontShowAgain: boolean) => void;
  onFocusMobilePane?: (pane: MobilePaneId) => void;
}

const PAD = 6;
const CARD_GAP = 14;

export const WalkthroughModal: React.FC<WalkthroughModalProps> = ({
  open,
  onClose,
  onFocusMobilePane,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [rect, setRect] = useState<HighlightRect | null>(null);

  const step = SPOTLIGHT_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === SPOTLIGHT_STEPS.length - 1;

  const measureTarget = useCallback(() => {
    const el = document.querySelector<HTMLElement>(step.selector);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) {
      setRect(null);
      return;
    }
    const top = Math.max(4, r.top - PAD);
    const left = Math.max(4, r.left - PAD);
    const right = Math.min(window.innerWidth - 4, r.right + PAD);
    const bottom = Math.min(window.innerHeight - 4, r.bottom + PAD);
    setRect({
      top,
      left,
      width: Math.max(0, right - left),
      height: Math.max(0, bottom - top),
    });
  }, [step.selector]);

  useEffect(() => {
    if (open) {
      setStepIndex(0);
      const existing = loadWalkthroughPrefs();
      setDontShowAgain(Boolean(existing?.dismissed));
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (window.innerWidth <= 900 && step.mobilePane && onFocusMobilePane) {
      onFocusMobilePane(step.mobilePane);
    }
    const raf = window.requestAnimationFrame(() => {
      measureTarget();
      // Re-measure once after mobile pane switches layout
      window.setTimeout(measureTarget, 80);
    });
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [open, step.mobilePane, onFocusMobilePane, measureTarget]);

  const handleFinish = useCallback(
    (forceDismiss?: boolean) => {
      const dismiss = forceDismiss ?? dontShowAgain;
      saveWalkthroughPrefs({ dismissed: dismiss, lastSeenAt: Date.now() });
      onClose(dismiss);
    },
    [dontShowAgain, onClose],
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleFinish();
      else if (e.key === 'ArrowRight' && !isLast) setStepIndex((i) => i + 1);
      else if (e.key === 'ArrowLeft' && !isFirst) setStepIndex((i) => i - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, isFirst, isLast, handleFinish]);

  if (!open) return null;

  // Position callout card next to the spotlight without overlapping it
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isMobile = vw <= 760;
  const cardWidth = Math.min(350, vw - 24);
  const estCardHeight = 250;

  let cardStyle: React.CSSProperties = {
    inlineSize: `${cardWidth}px`,
    insetBlockStart: `${Math.max(12, Math.round((vh - estCardHeight) / 2))}px`,
    insetInlineStart: `${Math.max(12, Math.round((vw - cardWidth) / 2))}px`,
  };

  if (rect && !isMobile) {
    const spaceRight = vw - (rect.left + rect.width);
    const spaceLeft = rect.left;
    const spaceBottom = vh - (rect.top + rect.height);
    const spaceTop = rect.top;

    let side: SpotlightStep['preferredSide'] = step.preferredSide;
    if (side === 'right' && spaceRight < cardWidth + CARD_GAP) {
      side = spaceLeft >= cardWidth + CARD_GAP ? 'left' : spaceBottom >= estCardHeight + CARD_GAP ? 'bottom' : 'top';
    } else if (side === 'left' && spaceLeft < cardWidth + CARD_GAP) {
      side = spaceRight >= cardWidth + CARD_GAP ? 'right' : spaceBottom >= estCardHeight + CARD_GAP ? 'bottom' : 'top';
    } else if (side === 'bottom' && spaceBottom < estCardHeight + CARD_GAP) {
      side = spaceTop >= estCardHeight + CARD_GAP ? 'top' : 'bottom';
    } else if (side === 'top' && spaceTop < estCardHeight + CARD_GAP) {
      side = spaceBottom >= estCardHeight + CARD_GAP ? 'bottom' : 'top';
    }

    if (side === 'right') {
      const top = Math.min(Math.max(12, rect.top + 16), Math.max(12, vh - estCardHeight - 16));
      cardStyle = {
        inlineSize: `${cardWidth}px`,
        insetBlockStart: `${top}px`,
        insetInlineStart: `${Math.min(vw - cardWidth - 12, rect.left + rect.width + CARD_GAP)}px`,
      };
    } else if (side === 'left') {
      const top = Math.min(Math.max(12, rect.top + 16), Math.max(12, vh - estCardHeight - 16));
      cardStyle = {
        inlineSize: `${cardWidth}px`,
        insetBlockStart: `${top}px`,
        insetInlineStart: `${Math.max(12, rect.left - cardWidth - CARD_GAP)}px`,
      };
    } else if (side === 'top') {
      const left = Math.min(
        Math.max(12, rect.left + rect.width / 2 - cardWidth / 2),
        vw - cardWidth - 12,
      );
      cardStyle = {
        inlineSize: `${cardWidth}px`,
        insetBlockEnd: `${Math.max(12, vh - rect.top + CARD_GAP)}px`,
        insetInlineStart: `${left}px`,
      };
    } else {
      const left = Math.min(
        Math.max(12, rect.left + rect.width / 2 - cardWidth / 2),
        vw - cardWidth - 12,
      );
      cardStyle = {
        inlineSize: `${cardWidth}px`,
        insetBlockStart: `${Math.min(vh - estCardHeight - 12, rect.top + rect.height + CARD_GAP)}px`,
        insetInlineStart: `${left}px`,
      };
    }
  } else if (rect && isMobile) {
    // On mobile, dock callout cleanly opposite the highlighted band
    const nearBottom = rect.top + rect.height / 2 > vh * 0.55;
    cardStyle = nearBottom
      ? {
          inlineSize: `${cardWidth}px`,
          insetBlockStart: '12px',
          insetInlineStart: '12px',
        }
      : {
          inlineSize: `${cardWidth}px`,
          insetBlockEnd: '12px',
          insetInlineStart: '12px',
        };
  }

  return (
    <div
      className="spotlight-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Guided walkthrough step ${stepIndex + 1} of ${SPOTLIGHT_STEPS.length}: ${step.title}`}
    >
      {/* Dimmed shield outside cutout — click outside does nothing accidental */}
      {rect ? (
        <div
          className="spotlight-cutout"
          aria-hidden="true"
          style={{
            top: `${rect.top}px`,
            left: `${rect.left}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
          }}
        />
      ) : (
        <div className="spotlight-fallback-scrim" aria-hidden="true" />
      )}

      {/* Floating Annotation Callout Card (positioned beside highlighted region) */}
      <div className="spotlight-callout" style={cardStyle}>
        <div className="spotlight-callout-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minInlineSize: 0 }}>
            <span
              className={`spotlight-badge-icon ${
                step.accent === 'ochre' ? 'spotlight-badge-icon--ochre' : 'spotlight-badge-icon--jade'
              }`}
            >
              {step.icon}
            </span>
            <div style={{ minInlineSize: 0 }}>
              <div className="section-kicker" style={{ margin: 0 }}>
                {step.kicker}
              </div>
              <h2 className="spotlight-title">{step.title}</h2>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            style={{ minBlockSize: '28px', padding: '0 0.35rem' }}
            aria-label="Close walkthrough"
            onClick={() => handleFinish()}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <p className="spotlight-body">{step.body}</p>
        <p className="spotlight-tip">{step.tip}</p>

        <div className="walkthrough-dots" role="tablist" aria-label="Walkthrough steps" style={{ marginBlock: '0.55rem 0.65rem' }}>
          {SPOTLIGHT_STEPS.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={idx === stepIndex}
              aria-label={`Step ${idx + 1}: ${s.title}`}
              className={`walkthrough-dot${idx === stepIndex ? ' walkthrough-dot--active' : ''}`}
              onClick={() => setStepIndex(idx)}
            />
          ))}
        </div>

        <div className="spotlight-footer">
          <label className="spotlight-check">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
            />
            <span>Don&apos;t show again</span>
          </label>

          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => handleFinish(true)}>
              Skip
            </button>
            {!isFirst && (
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft size={13} aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => handleFinish(true)}
              >
                <span>Start Rounding</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => setStepIndex((i) => Math.min(SPOTLIGHT_STEPS.length - 1, i + 1))}
              >
                <span>Next</span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
