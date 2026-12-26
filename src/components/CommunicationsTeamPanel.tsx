import React, { useState } from 'react';
import {
  Check,
  Lock,
  Mic,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  CaseFile,
  GlossaryTerm,
  PlayerState,
  ToolMasteryGate,
} from '../types/rounds';
import {
  CharacterPortrait,
  LeafSprig,
  type PortraitId,
} from './BotanicalVisuals';
import { GlossaryText } from './GlossaryText';
import type { UiStageTier } from './TopLedgerStrip';

export interface CastMember {
  id: PortraitId;
  shortName: string;
  roleLine: string;
  availability: 'attending' | 'in_person' | 'text_page' | 'notes_only';
  statusLine: string;
  canDelegate: boolean;
  minStage: 1 | 2 | 3;
  threadTitle: string;
  quickPrompts?: { label: string; question: string }[];
  delegateTasks?: {
    id: string;
    skillId: string;
    label: string;
    durationMin: number;
  }[];
}

export interface UnifiedThreadMessage {
  id: string;
  sender: 'player' | 'contact' | 'system';
  authorName: string;
  speakerPortrait?: PortraitId;
  text: string;
  timestamp: string;
  clueTag?: string;
  variant?: 'normal' | 'refresher' | 'mastery';
}

export interface ActiveDelegationJob {
  taskId: string;
  memberId: PortraitId;
  label: string;
  remainingMin: number;
}

export const CASE_CAST: CastMember[] = [
  {
    id: 'attending_chen',
    shortName: 'Dr. Chen',
    roleLine: 'Attending Coach',
    availability: 'attending',
    statusLine: 'No Time Cost',
    canDelegate: false,
    minStage: 1,
    threadTitle: 'Attending Coach · Dr. Chen (No Time Cost)',
    quickPrompts: [
      { label: 'Give me a nudge', question: 'What should I check next?' },
      { label: 'Meds or watch & wait?', question: 'Should I prescribe antibiotics or ear drops?' },
    ],
  },
  {
    id: 'family_leo_mom',
    shortName: 'Leo & Mom',
    roleLine: 'In Room · Live',
    availability: 'in_person',
    statusLine: 'Active',
    canDelegate: false,
    minStage: 1,
    threadTitle: 'Bedside Conversation (Leo & Mom Elena)',
    quickPrompts: [
      { label: 'When did fever start?', question: 'When did the cold and fever start, and which ear hurts?' },
      { label: 'Any home medicine?', question: 'Did you give any ibuprofen, pain medicine, or ear drops at home?' },
      { label: 'Any fluid leaking?', question: 'Have you been swimming or seen any fluid leaking out?' },
      { label: 'Drug allergies?', question: 'Does Leo have any medication allergies or past ear infections?' },
    ],
  },
  {
    id: 'ma_jordan',
    shortName: 'Nurse Jordan',
    roleLine: 'MA · Available',
    availability: 'in_person',
    statusLine: 'Available',
    canDelegate: true,
    minStage: 2,
    threadTitle: 'Medical Assistant · Jordan (Inline Delegation)',
    quickPrompts: [
      { label: 'Check room intake status', question: 'Did you notice anything else when rooming Leo?' },
    ],
    delegateTasks: [
      { id: 'del_vitals', skillId: 'vitals_bp', label: 'Measure Vital Signs & Weight', durationMin: 2 },
      { id: 'del_temp', skillId: 'vitals_temp', label: 'Check Oral Temperature', durationMin: 1 },
      { id: 'del_stetho', skillId: 'stethoscope', label: 'Prep Stethoscope Baseline', durationMin: 2 },
    ],
  },
  {
    id: 'rn_chloe',
    shortName: 'Chloe RN',
    roleLine: 'Off Shift',
    availability: 'notes_only',
    statusLine: 'Notes Only',
    canDelegate: false,
    minStage: 1,
    threadTitle: 'Off-Shift Triage Note · Chloe Vance, RN',
  },
  {
    id: 'pharm_samir',
    shortName: 'Pharmacy',
    roleLine: 'On Call · Paged',
    availability: 'text_page',
    statusLine: '2 min',
    canDelegate: true,
    minStage: 1,
    threadTitle: 'Clinic Pharmacist · Samir Patel, PharmD',
    quickPrompts: [
      { label: 'Amoxicillin dose (24 kg)', question: 'For a 7yo (24 kg, NKDA) with ear infection, what is first-line amoxicillin dosing?' },
      { label: 'Watch & wait rules?', question: 'When is watchful waiting appropriate for a 7-year-old with one-sided ear pain?' },
    ],
    delegateTasks: [
      { id: 'del_rx_check', skillId: 'soap_plan_safety', label: 'Verify 24 kg Dose & Allergy Safety', durationMin: 2 },
    ],
  },
  {
    id: 'icu_priya',
    shortName: 'Priya RN',
    roleLine: 'ER/ICU Nurse',
    availability: 'in_person',
    statusLine: 'Parallel',
    canDelegate: true,
    minStage: 3,
    threadTitle: 'ER / ICU Nurse · Priya (Parallel Workflows)',
    quickPrompts: [
      { label: 'Any vital trend shifts?', question: 'How do Leo’s vital trends compare to his 5 a.m. fever spike?' },
    ],
    delegateTasks: [
      { id: 'del_parallel_vitals', skillId: 'vitals_bp', label: 'Run Parallel Vital Signs + Trend', durationMin: 1 },
      { id: 'del_parallel_temp', skillId: 'vitals_temp', label: 'Repeat Temperature Check', durationMin: 1 },
    ],
  },
];

interface CommunicationsTeamPanelProps {
  caseFile: CaseFile;
  uiStage: UiStageTier;
  playerState: PlayerState;
  activeCastId: PortraitId;
  onSelectCast: (id: PortraitId) => void;
  threads: Record<string, UnifiedThreadMessage[]>;
  loggedStoryClues: string[];
  isPaging: boolean;
  activeJobs: ActiveDelegationJob[];
  pendingRationaleGate: ToolMasteryGate | null;
  rationaleError: string | null;
  pendingSecondOpinionTools: string[] | null;
  onSubmitRationale: (answer: string) => void;
  onCancelRationale: () => void;
  onSecondOpinionAction: (action: 'back' | 'proceed') => void;
  onSendMessage: (member: CastMember, text: string) => void;
  onLogClue: (clue: string) => void;
  onRunDelegation: (member: CastMember, task: NonNullable<CastMember['delegateTasks']>[number]) => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

export const CommunicationsTeamPanel: React.FC<CommunicationsTeamPanelProps> = ({
  caseFile,
  uiStage,
  playerState,
  activeCastId,
  onSelectCast,
  threads,
  loggedStoryClues,
  isPaging,
  activeJobs,
  pendingRationaleGate,
  rationaleError,
  pendingSecondOpinionTools,
  onSubmitRationale,
  onCancelRationale,
  onSecondOpinionAction,
  onSendMessage,
  onLogClue,
  onRunDelegation,
  onSelectTerm,
}) => {
  const [draft, setDraft] = useState('');
  const [rationaleDraft, setRationaleDraft] = useState('');
  const [voiceNotice, setVoiceNotice] = useState(false);
  const threadScrollRef = React.useRef<HTMLDivElement>(null);

  const visibleCast = CASE_CAST.filter((c) => c.minStage <= uiStage);
  const activeMember =
    visibleCast.find((c) => c.id === activeCastId) ?? visibleCast[0];
  const messages = threads[activeMember.id] ?? [];

  React.useEffect(() => {
    const el = threadScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [activeMember.id, messages.length, isPaging]);

  const activeRefresherCount = Object.values(playerState.skills).filter((s) =>
    Boolean(s.refresher_reason),
  ).length;
  const attendingNeedsAttention =
    activeRefresherCount > 0 ||
    Boolean(pendingRationaleGate) ||
    Boolean(pendingSecondOpinionTools);

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || activeMember.availability === 'notes_only' || isPaging) return;
    onSendMessage(activeMember, trimmed);
    setDraft('');
  };

  const handleSubmitGate = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitRationale(rationaleDraft);
    setRationaleDraft('');
  };

  const triageContact = caseFile.contacts.find((c) => c.availability === 'notes_only');

  return (
    <section className="journal-panel" aria-label="Communications and Team">
      <div className="panel-ornate-header">
        <LeafSprig className="leaf-sprig--left" />
        <h2 className="panel-ornate-title">Communications &amp; Team</h2>
        <LeafSprig flip className="leaf-sprig--right" />
      </div>

      {/* Single-Row Unified Character Portrait Strip (including Dr. Chen Attending) */}
      <div className="portrait-strip" role="group" aria-label="Case team and contacts">
        {visibleCast.map((member) => {
          const isSelected = member.id === activeMember.id;
          const job = activeJobs.find((j) => j.memberId === member.id);
          const isAttendingAlert =
            member.id === 'attending_chen' && attendingNeedsAttention;

          return (
            <button
              key={member.id}
              type="button"
              className="portrait-card"
              aria-pressed={isSelected}
              onClick={() => {
                setVoiceNotice(false);
                onSelectCast(member.id);
              }}
            >
              <span
                className={`portrait-status-dot ${
                  isAttendingAlert || member.availability === 'text_page'
                    ? 'portrait-status-dot--amber'
                    : member.availability === 'notes_only'
                      ? 'portrait-status-dot--muted'
                      : ''
                }`}
                aria-hidden="true"
              />
              <CharacterPortrait id={member.id} size={40} />
              <span className="portrait-name">{member.shortName}</span>
              <span className="portrait-meta">{member.roleLine}</span>
              {job ? (
                <span className="portrait-badge-mini portrait-badge-mini--jade">
                  Working • {job.remainingMin}m
                </span>
              ) : isAttendingAlert ? (
                <span className="portrait-badge-mini">
                  {pendingRationaleGate
                    ? 'Explain'
                    : pendingSecondOpinionTools
                      ? 'Check'
                      : 'Refresher'}
                </span>
              ) : member.id === 'attending_chen' ? (
                <span className="portrait-badge-mini portrait-badge-mini--jade">
                  No Time Cost
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Active Character Thread Subheader */}
      <div className="thread-subheader">
        <span className="thread-title">{activeMember.threadTitle}</span>
        <span
          className={`channel-pill ${
            activeMember.availability === 'text_page'
              ? 'channel-pill--amber'
              : activeMember.availability === 'notes_only'
                ? 'channel-pill--muted'
                : ''
          }`}
        >
          {activeMember.id === 'attending_chen'
            ? 'No Time Cost'
            : activeMember.availability === 'in_person'
              ? 'In Room · Live'
              : activeMember.availability === 'text_page'
                ? 'On Call · 2 min'
                : 'Off Shift · Read Only'}
        </span>
      </div>

      {/* Inline Delegation Capabilities inside Delegate Contact's own panel */}
      {activeMember.canDelegate &&
        activeMember.delegateTasks &&
        (uiStage >= 2 || activeMember.id === 'pharm_samir') && (
          <div className="inline-delegation-box">
            <div className="section-kicker" style={{ color: 'var(--jade)', margin: 0 }}>
              Inline Delegation · {activeMember.shortName}
            </div>
            <div className="delegation-chips-row">
              {activeMember.delegateTasks.map((task) => {
                const skill = playerState.skills[task.skillId];
                const unlocked =
                  Boolean(skill?.delegation_unlocked) ||
                  (skill && skill.level >= 2 && !skill.refresher_reason && uiStage >= 2);
                const busy = activeJobs.some((j) => j.taskId === task.id);

                return (
                  <button
                    key={task.id}
                    type="button"
                    className={`delegate-task-btn ${
                      unlocked ? '' : 'delegate-task-btn--locked'
                    }`}
                    disabled={!unlocked || busy}
                    title={
                      unlocked
                        ? `Delegate ${task.label} (${task.durationMin} sim min)`
                        : `Locked — complete ${task.skillId} once manually to unlock delegation`
                    }
                    onClick={() => onRunDelegation(activeMember, task)}
                  >
                    {unlocked ? (
                      <Sparkles size={12} aria-hidden="true" />
                    ) : (
                      <Lock size={12} aria-hidden="true" />
                    )}
                    <span>
                      {busy
                        ? `Working: ${task.label}`
                        : unlocked
                          ? `Delegate: ${task.label}`
                          : `${task.label} (Master first)`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

      {/* Non-Modal Inline Level 2 Explain-to-Unlock / Refresher Prompt inside Dr. Chen's panel */}
      {activeMember.id === 'attending_chen' && pendingRationaleGate && (
        <form className="inline-gate-card" onSubmit={handleSubmitGate}>
          <div className="section-kicker" style={{ color: 'var(--ochre)', margin: 0 }}>
            Explain-to-Unlock · {pendingRationaleGate.label}
          </div>
          <label
            htmlFor="inline-rationale-input"
            style={{
              display: 'block',
              fontFamily: 'var(--font-serif)',
              fontWeight: 700,
              fontSize: '0.9rem',
              margin: '0.2rem 0 0.35rem',
            }}
          >
            {pendingRationaleGate.level_2_prompt}
          </label>
          <textarea
            id="inline-rationale-input"
            className="text-area"
            style={{ minBlockSize: '52px' }}
            placeholder="Plain English passes! Link this check to Leo right now…"
            value={rationaleDraft}
            onChange={(e) => setRationaleDraft(e.target.value)}
            autoFocus
          />
          {rationaleError && (
            <p
              role="alert"
              style={{
                margin: '0.3rem 0 0',
                fontSize: '0.76rem',
                color: 'var(--ochre)',
                fontWeight: 700,
              }}
            >
              {rationaleError}
            </p>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem', marginBlockStart: '0.45rem' }}>
            <button type="button" className="btn btn--sm" onClick={onCancelRationale}>
              Later
            </button>
            <button type="submit" className="btn btn--sm btn--primary">
              Unlock &amp; Record
            </button>
          </div>
        </form>
      )}

      {/* Non-Modal Inline Second-Opinion Nudge inside Dr. Chen's panel */}
      {activeMember.id === 'attending_chen' && pendingSecondOpinionTools && (
        <div className="inline-gate-card">
          <div className="section-kicker" style={{ color: 'var(--ochre)', margin: 0 }}>
            Second-Opinion Pause · Optional
          </div>
          <p style={{ margin: '0.25rem 0 0.5rem', fontSize: '0.82rem' }}>
            {caseFile.second_opinion_nudge.nudge_message}{' '}
            (Unchecked: <code>{pendingSecondOpinionTools.join(', ')}</code>)
          </p>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn--sm btn--primary"
              onClick={() => onSecondOpinionAction('back')}
            >
              Check Ear / Temp First
            </button>
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => onSecondOpinionAction('proceed')}
            >
              Finish &amp; Debrief Anyway
            </button>
          </div>
        </div>
      )}

      {/* Main Message Thread or Off-Shift Read-Only Note */}
      {activeMember.availability === 'notes_only' ? (
        <>
          <div className="thread-scroll">
            <div className="static-note-card">
              <p className="section-kicker" style={{ margin: 0 }}>
                Static Handoff Note · {triageContact?.note_timestamp ?? '08:42 · Off Shift'}
              </p>
              <p className="static-note-prose">
                <GlossaryText
                  text={triageContact?.static_note ?? ''}
                  terms={caseFile.glossary_terms}
                  onSelectTerm={onSelectTerm}
                />
              </p>
              <div className="msg-clue-bar">
                <span style={{ fontSize: '0.74rem', color: 'var(--ochre)', fontWeight: 600 }}>
                  Missing context: which ear, temperature, and home meds.
                </span>
                <button
                  type="button"
                  className="btn btn--sm"
                  disabled={loggedStoryClues.some((c) => c.startsWith('Off-shift triage note'))}
                  onClick={() =>
                    onLogClue(
                      'Off-shift triage note: Walk-in after cold & poor sleep; thermometer battery failed so intake vital signs left blank.',
                    )
                  }
                >
                  {loggedStoryClues.some((c) => c.startsWith('Off-shift triage note')) ? (
                    <>
                      <Check size={12} aria-hidden="true" />
                      <span>Logged</span>
                    </>
                  ) : (
                    <>
                      <Plus size={12} aria-hidden="true" />
                      <span>Log to Notes</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
          <div className="locked-channel-bar">
            <Lock size={14} aria-hidden="true" />
            <span>
              <strong>Chloe Vance, RN</strong> is off shift — read-only note. Ask Leo &amp; Mom live for missing details.
            </span>
          </div>
        </>
      ) : (
        <>
          <div ref={threadScrollRef} className="thread-scroll" aria-live="polite">
            {messages.map((msg) => {
              const isPlayer = msg.sender === 'player';
              const isLogged = msg.clueTag
                ? loggedStoryClues.includes(msg.clueTag)
                : false;
              return (
                <div
                  key={msg.id}
                  className={`msg-row ${isPlayer ? 'msg-row--player' : ''}`}
                >
                  {!isPlayer && (
                    <CharacterPortrait
                      id={msg.speakerPortrait ?? activeMember.id}
                      size={30}
                    />
                  )}
                  <div
                    className={`msg-bubble ${
                      msg.variant === 'refresher' ? 'msg-bubble--refresher' : ''
                    }`}
                  >
                    <div className="msg-meta">
                      <span className="msg-author">{msg.authorName}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem' }}>
                        {msg.timestamp}
                      </span>
                    </div>
                    <div>
                      <GlossaryText
                        text={msg.text}
                        terms={caseFile.glossary_terms}
                        onSelectTerm={onSelectTerm}
                      />
                    </div>
                    {msg.clueTag && (
                      <div className="msg-clue-bar">
                        <span style={{ fontSize: '0.71rem', color: 'var(--ink-muted)' }}>
                          {msg.clueTag}
                        </span>
                        <button
                          type="button"
                          className="btn btn--sm"
                          disabled={isLogged}
                          onClick={() => onLogClue(msg.clueTag!)}
                        >
                          {isLogged ? (
                            <>
                              <Check size={12} aria-hidden="true" />
                              <span>Logged</span>
                            </>
                          ) : (
                            <>
                              <Plus size={12} aria-hidden="true" />
                              <span>Add Clue</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {isPaging && activeMember.availability === 'text_page' && (
              <div className="box" style={{ fontSize: '0.78rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
                Paging {activeMember.shortName}… (+2 simulated min)
              </div>
            )}
          </div>

          {/* Reusable Channel Composer with Optional Voice Button Slot */}
          <div className="thread-composer">
            <form className="composer-input-row" onSubmit={handleSubmitChat}>
              <label htmlFor="unified-chat-input" className="visually-hidden">
                Message {activeMember.shortName}
              </label>
              <input
                id="unified-chat-input"
                type="text"
                className="text-input"
                placeholder={
                  activeMember.id === 'attending_chen'
                    ? 'Ask Dr. Chen (no time cost)…'
                    : activeMember.availability === 'text_page'
                      ? `Page ${activeMember.shortName} (2 sim min)…`
                      : `Ask ${activeMember.shortName} a question…`
                }
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={isPaging}
              />
              {activeMember.availability === 'in_person' && (
                <button
                  type="button"
                  className="btn btn--sm"
                  aria-pressed={voiceNotice}
                  title="Voice channel slot (coming soon)"
                  onClick={() => setVoiceNotice((prev) => !prev)}
                >
                  <Mic size={13} aria-hidden="true" />
                  <span>Voice</span>
                </button>
              )}
              <button
                type="submit"
                className="btn btn--sm btn--primary"
                disabled={isPaging || !draft.trim()}
              >
                <Send size={13} aria-hidden="true" />
                <span>Send</span>
              </button>
            </form>

            {voiceNotice && (
              <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                Voice mode slot ready for live audio integration—use text or quick prompts for now.
              </div>
            )}

            {activeMember.quickPrompts && activeMember.quickPrompts.length > 0 && (
              <div className="quick-prompts-row">
                {activeMember.quickPrompts.map((qp) => (
                  <button
                    key={qp.label}
                    type="button"
                    className="quick-prompt-chip"
                    disabled={isPaging}
                    onClick={() => onSendMessage(activeMember, qp.question)}
                  >
                    {qp.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
};
