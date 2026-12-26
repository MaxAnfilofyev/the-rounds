import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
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
import type { ScaffoldingProfile } from '../lib/scaffolding';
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
    roleLine: 'Attending · Free',
    availability: 'attending',
    statusLine: 'No Time Cost',
    canDelegate: false,
    minStage: 1,
    threadTitle: 'Attending Coach · Dr. Chen',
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
    statusLine: 'Live',
    canDelegate: false,
    minStage: 1,
    threadTitle: 'Bedside Conversation (Leo & Mom)',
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
    threadTitle: 'Medical Assistant · Jordan',
    quickPrompts: [
      { label: 'Room intake check?', question: 'Did you notice anything else when rooming Leo?' },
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
    roleLine: 'Off Shift · Notes',
    availability: 'notes_only',
    statusLine: 'Notes Only',
    canDelegate: false,
    minStage: 1,
    threadTitle: 'Off-Shift Note · Chloe Vance, RN',
  },
  {
    id: 'pharm_samir',
    shortName: 'Pharmacy',
    roleLine: 'On Call · 2m',
    availability: 'text_page',
    statusLine: '2 min',
    canDelegate: true,
    minStage: 1,
    threadTitle: 'Pharmacist · Samir Patel, PharmD',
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
    roleLine: 'ER/ICU · Parallel',
    availability: 'in_person',
    statusLine: 'Parallel',
    canDelegate: true,
    minStage: 3,
    threadTitle: 'ER / ICU Nurse · Priya',
    quickPrompts: [
      { label: 'Vital trend shifts?', question: 'How do Leo’s vital trends compare to his 5 a.m. fever spike?' },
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
  scaffolding: ScaffoldingProfile;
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
  onRunDelegation: (
    member: CastMember,
    task: NonNullable<CastMember['delegateTasks']>[number],
  ) => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

export const CommunicationsTeamPanel: React.FC<CommunicationsTeamPanelProps> = ({
  caseFile,
  uiStage,
  playerState,
  scaffolding,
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
  const [teamShelfOpen, setTeamShelfOpen] = useState(false);
  const threadScrollRef = useRef<HTMLDivElement>(null);

  const visibleCast = CASE_CAST.filter((c) => c.minStage <= uiStage);
  const activeMember =
    visibleCast.find((c) => c.id === activeCastId) ?? visibleCast[0];
  const messages = threads[activeMember.id] ?? [];

  useEffect(() => {
    const el = threadScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeMember.id, messages.length, isPaging]);

  const activeRefresherCount = Object.values(playerState.skills).filter((s) =>
    Boolean(s.refresher_reason),
  ).length;
  const attendingNeedsAttention =
    activeRefresherCount > 0 ||
    Boolean(pendingRationaleGate) ||
    Boolean(pendingSecondOpinionTools);

  // Progressive disclosure in the compact cast bar:
  // Active person is expanded pill; up to 3 other contacts appear as 34px circular avatar chips;
  // any remaining contacts tuck cleanly behind "+N Team" disclosure pill!
  const otherContacts = visibleCast.filter((m) => m.id !== activeMember.id);
  const inlineAvatars = otherContacts.slice(0, 3);
  const overflowContacts = otherContacts.slice(3);
  const overflowHasJob = overflowContacts.some((m) =>
    activeJobs.some((j) => j.memberId === m.id),
  );

  // Training-wheels fade for suggested prompts!
  // Dr. Chen always keeps up to 1-2 coach nudges if desired, while patient/contact prompts fade 4 -> 2 -> 0
  const rawPrompts = activeMember.quickPrompts ?? [];
  const visiblePrompts =
    activeMember.id === 'attending_chen'
      ? rawPrompts.slice(0, Math.max(1, scaffolding.maxSuggestedQuestions))
      : rawPrompts.slice(0, scaffolding.maxSuggestedQuestions);

  const activeJob = activeJobs.find((j) => j.memberId === activeMember.id);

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

  const getStatusDotClass = (member: CastMember) => {
    if (member.id === 'attending_chen' && attendingNeedsAttention) {
      return 'portrait-status-dot portrait-status-dot--amber';
    }
    if (member.availability === 'text_page') {
      return 'portrait-status-dot portrait-status-dot--amber';
    }
    if (member.availability === 'notes_only') {
      return 'portrait-status-dot portrait-status-dot--muted';
    }
    return 'portrait-status-dot';
  };

  return (
    <section className="journal-panel" aria-label="Communications and Team">
      <div className="panel-ornate-header">
        <LeafSprig className="leaf-sprig--left" />
        <h2 className="panel-ornate-title">Communications &amp; Team</h2>
        <LeafSprig flip className="leaf-sprig--right" />
      </div>

      {/* Compact Single-Row Progressive-Disclosure Cast Bar (~44px tall!) */}
      <div className="compact-cast-bar" role="group" aria-label="Switch conversation contact">
        {/* Expanded Active Contact Pill */}
        <button
          type="button"
          className="cast-pill-active"
          aria-pressed={true}
          onClick={() => setTeamShelfOpen((prev) => !prev)}
          title="Active conversation — tap other avatars or +Team to switch"
        >
          <CharacterPortrait id={activeMember.id} size={28} />
          <span className="cast-pill-text">
            <span className="cast-pill-name">{activeMember.shortName}</span>
            <span className="cast-pill-sub">
              {activeJob
                ? `Working • ${activeJob.remainingMin}m`
                : activeMember.id === 'attending_chen'
                  ? attendingNeedsAttention
                    ? 'Needs attention · Free'
                    : 'No Time Cost'
                  : activeMember.roleLine}
            </span>
          </span>
        </button>

        {/* Compact Circular Avatar Chips for Other Contacts */}
        {inlineAvatars.map((member) => {
          const isAlert =
            (member.id === 'attending_chen' && attendingNeedsAttention) ||
            activeJobs.some((j) => j.memberId === member.id);
          return (
            <button
              key={member.id}
              type="button"
              className={`cast-avatar-chip ${isAlert ? 'cast-avatar-chip--alert' : ''}`}
              aria-label={`Switch to ${member.shortName} (${member.roleLine})`}
              title={`${member.shortName} · ${member.roleLine}`}
              onClick={() => {
                setVoiceNotice(false);
                setTeamShelfOpen(false);
                onSelectCast(member.id);
              }}
            >
              <CharacterPortrait id={member.id} size={28} />
              <span className={getStatusDotClass(member)} aria-hidden="true" />
            </button>
          );
        })}

        {/* Progressive-Disclosure Overflow Pill when 5+ Contacts exist (Stage 2-4) */}
        {overflowContacts.length > 0 && (
          <button
            type="button"
            className="cast-more-btn"
            aria-expanded={teamShelfOpen}
            onClick={() => setTeamShelfOpen((prev) => !prev)}
            title="Show more team members"
          >
            <span>+{overflowContacts.length}</span>
            {teamShelfOpen ? (
              <ChevronUp size={12} aria-hidden="true" />
            ) : (
              <ChevronDown size={12} aria-hidden="true" />
            )}
            {overflowHasJob && (
              <span className="portrait-status-dot" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Expandable Team Roster Shelf (Only opens on demand) */}
      {teamShelfOpen && visibleCast.length > 1 && (
        <div className="cast-overflow-shelf" role="group" aria-label="All case contacts">
          {visibleCast.map((member) => {
            const job = activeJobs.find((j) => j.memberId === member.id);
            return (
              <button
                key={member.id}
                type="button"
                className="cast-shelf-btn"
                aria-pressed={member.id === activeMember.id}
                onClick={() => {
                  setVoiceNotice(false);
                  setTeamShelfOpen(false);
                  onSelectCast(member.id);
                }}
              >
                <CharacterPortrait id={member.id} size={22} />
                <span>{member.shortName}</span>
                <span style={{ fontSize: '0.67rem', color: 'var(--ink-subtle)' }}>
                  {job ? `Working • ${job.remainingMin}m` : member.statusLine}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Inline Delegation Capabilities inside Delegate Contact's Own Panel */}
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
                        : `Locked — perform ${task.skillId} once manually to unlock delegation`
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
                          : `${task.label} (Locked)`}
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
              fontSize: '0.88rem',
              margin: '0.2rem 0 0.35rem',
            }}
          >
            {pendingRationaleGate.level_2_prompt}
          </label>
          <textarea
            id="inline-rationale-input"
            className="text-area"
            style={{ minBlockSize: '50px' }}
            placeholder="Plain English passes! Link this check to Leo right now…"
            value={rationaleDraft}
            onChange={(e) => setRationaleDraft(e.target.value)}
            autoFocus
          />
          {rationaleError && (
            <p
              role="alert"
              style={{
                margin: '0.28rem 0 0',
                fontSize: '0.75rem',
                color: 'var(--ochre)',
                fontWeight: 700,
              }}
            >
              {rationaleError}
            </p>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem', marginBlockStart: '0.4rem' }}>
            <button type="button" className="btn btn--sm" onClick={onCancelRationale}>
              Later
            </button>
            <button type="submit" className="btn btn--sm btn--primary">
              Unlock &amp; Record
            </button>
          </div>
        </form>
      )}

      {/* Non-Modal Inline Second-Opinion Pause inside Dr. Chen's panel */}
      {activeMember.id === 'attending_chen' && pendingSecondOpinionTools && (
        <div className="inline-gate-card">
          <div className="section-kicker" style={{ color: 'var(--ochre)', margin: 0 }}>
            Second-Opinion Pause · Optional
          </div>
          <p style={{ margin: '0.25rem 0 0.48rem', fontSize: '0.81rem' }}>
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
                <span style={{ fontSize: '0.73rem', color: 'var(--ochre)', fontWeight: 600 }}>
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
                      size={28}
                    />
                  )}
                  <div
                    className={`msg-bubble ${
                      msg.variant === 'refresher' ? 'msg-bubble--refresher' : ''
                    }`}
                  >
                    <div className="msg-meta">
                      <span className="msg-author">{msg.authorName}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem' }}>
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

          {/* Reusable Channel Composer + Fading Training-Wheels Prompt Chips */}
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
                      ? `Page ${activeMember.shortName} (2 min)…`
                      : `Ask ${activeMember.shortName}…`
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
                Voice mode slot ready for live audio integration—use text for now.
              </div>
            )}

            {/* Suggested Questions Fade Out as Marina Advances (4 -> 2 -> 0) */}
            {visiblePrompts.length > 0 && (
              <div className="quick-prompts-row" aria-label="Suggested starter questions">
                {visiblePrompts.map((qp) => (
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
