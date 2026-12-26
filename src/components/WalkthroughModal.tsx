import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  MessageSquare,
  NotebookPen,
  Stethoscope,
  TrendingUp,
} from 'lucide-react';
import { ModalDialog } from './ModalDialog';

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

interface WalkthroughStep {
  kicker: string;
  title: string;
  body: string;
  tip: string;
  icon: React.ReactNode;
  accent: 'jade' | 'ochre';
}

const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    kicker: 'Step 1 of 5 · Goal',
    title: 'Welcome to The Rounds',
    body: 'Work through realistic bedside cases at your own pace: interview the patient and family, examine them yourself, weigh competing possibilities, and choose a safe care plan.',
    tip: 'Where to start: introduce yourself in Communications & Team or look closely at the patient photo in Room 2.',
    icon: <Compass size={22} aria-hidden="true" />,
    accent: 'jade',
  },
  {
    kicker: 'Step 2 of 5 · Left Panel',
    title: 'Communications & Team',
    body: 'Everyone you can talk to lives in the top bar of the left panel. Warm ochre pills are the Patient & Family in the room (like Leo and his mom Elena). Calm jade pills are your Care Team & Advisors (Dr. Chen for clinical coaching, Dr. Noor for science deep-dives).',
    tip: 'Dr. Chen and Dr. Noor never cost simulated visit time. Selecting Dr. Noor opens diagrams and interactive labs beside your chat.',
    icon: <MessageSquare size={22} aria-hidden="true" />,
    accent: 'ochre',
  },
  {
    kicker: 'Step 3 of 5 · Center & Bottom Bar',
    title: 'Active View & Bedside Tools',
    body: 'Start in the Bedside Room to inspect the patient photo and log what you notice—type or tap any microphone icon to dictate. Then pick tools from the bottom tray (Ear Scope, Stethoscope, Thermometer, Vitals) to examine the patient directly.',
    tip: 'Findings stay unlabelled at first so you can practice interpreting them yourself. Tap "Ask Dr. Chen" whenever you want a hint or walkthrough.',
    icon: <Stethoscope size={22} aria-hidden="true" />,
    accent: 'jade',
  },
  {
    kicker: 'Step 4 of 5 · Right Panel',
    title: 'Living Case Notes & Term Hints',
    body: 'Save key clues, write down competing possibilities, note how you will test or rule each one out, and submit your Action Plan when ready. Tap any underlined medical term—or highlight any word anywhere on screen—for a plain-English explanation.',
    tip: 'Clicking a chat bubble or highlighting a phrase lets you distill it straight into Case Notes.',
    icon: <NotebookPen size={22} aria-hidden="true" />,
    accent: 'jade',
  },
  {
    kicker: 'Step 5 of 5 · Progression',
    title: 'How You Grow Across Cases',
    body: 'As you complete cases and lean less on hints or term lookups, you will progress into new patients across Urgent Care, ER, and ICU settings—with fewer prompts, more diagnostic tools, and team members who can handle delegated tasks.',
    tip: 'You can reopen this Guide anytime from the top header.',
    icon: <TrendingUp size={22} aria-hidden="true" />,
    accent: 'ochre',
  },
];

interface WalkthroughModalProps {
  open: boolean;
  onClose: (dontShowAgain: boolean) => void;
}

export const WalkthroughModal: React.FC<WalkthroughModalProps> = ({ open, onClose }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    if (open) {
      setStepIndex(0);
      const existing = loadWalkthroughPrefs();
      setDontShowAgain(Boolean(existing?.dismissed));
    }
  }, [open]);

  const step = WALKTHROUGH_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === WALKTHROUGH_STEPS.length - 1;

  const handleFinish = (forceDismiss?: boolean) => {
    const dismiss = forceDismiss ?? dontShowAgain;
    saveWalkthroughPrefs({ dismissed: dismiss, lastSeenAt: Date.now() });
    onClose(dismiss);
  };

  return (
    <ModalDialog
      open={open}
      onClose={() => handleFinish()}
      title="Quick Walkthrough · How The Rounds Works"
      subtitle="A 30-second tour of the main screen — reopen anytime from Guide in the top bar."
      footer={
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
            inlineSize: '100%',
          }}
        >
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.8rem',
              color: 'var(--ink-muted)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
            />
            <span>Don&apos;t show automatically again</span>
          </label>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => handleFinish(true)}>
              Skip Tour
            </button>
            {!isFirst && (
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft size={14} aria-hidden="true" />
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
                onClick={() => setStepIndex((i) => Math.min(WALKTHROUGH_STEPS.length - 1, i + 1))}
              >
                <span>Next</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="walkthrough-card">
        <div
          className={`walkthrough-icon-badge ${
            step.accent === 'ochre' ? 'walkthrough-icon-badge--ochre' : 'walkthrough-icon-badge--jade'
          }`}
        >
          {step.icon}
        </div>

        <div className="walkthrough-copy">
          <p className="section-kicker" style={{ margin: 0 }}>
            {step.kicker}
          </p>
          <h2 className="walkthrough-title">{step.title}</h2>
          <p className="walkthrough-body">{step.body}</p>
          <p className="walkthrough-tip">{step.tip}</p>
        </div>
      </div>

      <div className="walkthrough-dots" role="tablist" aria-label="Walkthrough steps">
        {WALKTHROUGH_STEPS.map((s, idx) => (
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
    </ModalDialog>
  );
};
