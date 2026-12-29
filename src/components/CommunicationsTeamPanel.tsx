import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Lock,
  Mic,
  NotebookPen,
  Send,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import type {
  CaseFile,
  ConceptDepth,
  GlossaryTerm,
  PlayerState,
  ToolMasteryGate,
} from '../types/rounds';
import type { ScaffoldingProfile } from '../lib/scaffolding';
import { useSpeechDictation } from '../lib/useSpeechDictation';
import {
  CharacterPortrait,
  LeafSprig,
  type PortraitId,
} from './BotanicalVisuals';
import { DictationMicButton } from './DictationMicButton';
import { GlossaryText } from './GlossaryText';
import { SocraticScienceTutor } from './SocraticScienceTutor';
import type { UiStageTier } from './TopLedgerStrip';

export interface CastMember {
  id: PortraitId;
  group: 'patient_family' | 'care_team';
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

/**
 * Key clinical passages softly highlighted ONLY in Tier 1 ('guided')
 * as guided clinical support for learning what belongs in Living Case Notes.
 */
const GUIDED_HIGHLIGHT_PHRASES = [
  'waking up crying at 2 a.m. holding her ear',
  'like water got stuck inside',
  'thumps when I lie down',
  "ibuprofen around 5:00 a.m.",
  'about four hours ago',
  "didn't put any drops in her ear",
  'Just my right ear',
  'Pushing the outside part is okay',
  'especially when I lie flat',
  'No drug allergies at all',
  'took amoxicillin once',
  'runny nose started five days ago',
  'about 36 hours into the ear pain',
  'pillow was dry',
  'too cold for the pool',
  'big runny nose all week',
  'did not specify laterality',
  'Triage thermometer battery failed mid-intake',
  'No home meds documented',
  'oral amoxicillin',
  'shared-decision watchful waiting',
];

export const CASE_CAST: CastMember[] = [
  {
    id: 'patient_leo',
    group: 'patient_family',
    shortName: 'Leah (22)',
    roleLine: 'Patient · In Room',
    availability: 'in_person',
    statusLine: 'Live',
    canDelegate: false,
    minStage: 1,
    threadTitle: 'Patient · Leah Alvarez (Age 22)',
    quickPrompts: [
      { label: 'Which ear hurts?', question: 'Which ear is bothering you, Leah, and does the outside hurt if you touch it?' },
      { label: 'Any swimming or leaking?', question: 'Have you been swimming lately, or noticed any fluid leaking out of your ear?' },
      { label: 'Cold or sore throat?', question: 'Have you had a cold, cough, or sore throat recently?' },
    ],
  },
  {
    id: 'mom_elena',
    group: 'patient_family',
    shortName: 'Mom (Elena)',
    roleLine: 'Caregiver · In Room',
    availability: 'in_person',
    statusLine: 'Live',
    canDelegate: false,
    minStage: 1,
    threadTitle: 'Caregiver · Elena Alvarez (Mom)',
    quickPrompts: [
      { label: 'Exact timeline?', question: 'When did the cold start, and when did the ear pain begin?' },
      { label: 'Any home medicine?', question: 'Did Leah take any fever medicine, pain relievers, or ear drops at home?' },
      { label: 'Drug allergies?', question: 'Does Leah have any medication allergies or a history of ear infections?' },
    ],
  },
  {
    id: 'attending_chen',
    group: 'care_team',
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
    id: 'science_noor',
    group: 'care_team',
    shortName: 'Dr. Noor',
    roleLine: 'Science Advisor · Free',
    availability: 'attending',
    statusLine: 'No Time Cost',
    canDelegate: false,
    minStage: 1,
    threadTitle: 'Science Advisor · Dr. Noor Al-Mansoor, PhD',
    quickPrompts: [],
  },
  {
    id: 'ma_jordan',
    group: 'care_team',
    shortName: 'Nurse Jordan',
    roleLine: 'MA · Available',
    availability: 'in_person',
    statusLine: 'Available',
    canDelegate: true,
    minStage: 2,
    threadTitle: 'Medical Assistant · Jordan',
    quickPrompts: [
      { label: 'Room intake check?', question: 'Did you notice anything else when rooming Leah?' },
    ],
    delegateTasks: [
      { id: 'del_vitals', skillId: 'vitals_bp', label: 'Measure Vital Signs & Weight', durationMin: 2 },
      { id: 'del_temp', skillId: 'vitals_temp', label: 'Check Oral Temperature', durationMin: 1 },
      { id: 'del_stetho', skillId: 'stethoscope', label: 'Prep Stethoscope Baseline', durationMin: 2 },
    ],
  },
  {
    id: 'rn_chloe',
    group: 'care_team',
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
    group: 'care_team',
    shortName: 'Pharmacy',
    roleLine: 'On Call · 2m',
    availability: 'text_page',
    statusLine: '2 min',
    canDelegate: true,
    minStage: 1,
    threadTitle: 'Pharmacist · Samir Patel, PharmD',
    quickPrompts: [
      { label: 'Amoxicillin dose (59 kg)', question: 'For a 22yo (59 kg, NKDA) with ear infection, what is first-line amoxicillin dosing?' },
      { label: 'Watch & wait rules?', question: 'When is watchful waiting appropriate for a 22-year-old with one-sided ear pain?' },
    ],
    delegateTasks: [
      { id: 'del_rx_check', skillId: 'soap_plan_safety', label: 'Verify dose and allergy safety', durationMin: 2 },
    ],
  },
  {
    id: 'icu_priya',
    group: 'care_team',
    shortName: 'Priya RN',
    roleLine: 'ER/ICU · Parallel',
    availability: 'in_person',
    statusLine: 'Parallel',
    canDelegate: true,
    minStage: 3,
    threadTitle: 'ER / ICU Nurse · Priya',
    quickPrompts: [
      { label: 'Vital trend shifts?', question: 'How do Leah’s vital trends compare to her 5 a.m. fever spike?' },
    ],
    delegateTasks: [
      { id: 'del_parallel_vitals', skillId: 'vitals_bp', label: 'Run Parallel Vital Signs + Trend', durationMin: 1 },
      { id: 'del_parallel_temp', skillId: 'vitals_temp', label: 'Repeat Temperature Check', durationMin: 1 },
    ],
  },
];

interface ActiveNoteCapture {
  sourceId: string;
  draftText: string;
  suggestedSummary?: string;
  fromSelection: boolean;
}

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
  focusScienceConceptId?: string | null;
  onExploreConcepts?: (conceptIds: string[], depth?: ConceptDepth) => void;
  onLogTriageVitals?: () => void;
  triageVitalsLogged?: boolean;
}

/**
 * Renders message prose with optional Tier 1 ('guided') soft passage highlights
 * while keeping medical root-word tooltips clickable.
 */
const PassageAwareText: React.FC<{
  text: string;
  enableHighlights: boolean;
  terms: GlossaryTerm[];
  onSelectTerm: (term: GlossaryTerm) => void;
  onClickHighlight: (phrase: string) => void;
}> = ({ text, enableHighlights, terms, onSelectTerm, onClickHighlight }) => {
  if (!enableHighlights) {
    return <GlossaryText text={text} terms={terms} onSelectTerm={onSelectTerm} />;
  }

  const escaped = GUIDED_HIGHLIGHT_PHRASES.map((p) =>
    p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  ).sort((a, b) => b.length - a.length);
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(regex);

  if (parts.length === 1) {
    return <GlossaryText text={text} terms={terms} onSelectTerm={onSelectTerm} />;
  }

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = GUIDED_HIGHLIGHT_PHRASES.some(
          (p) => p.toLowerCase() === part.toLowerCase(),
        );
        if (!isMatch) {
          return (
            <GlossaryText
              key={idx}
              text={part}
              terms={terms}
              onSelectTerm={onSelectTerm}
            />
          );
        }
        return (
          <mark
            key={idx}
            className="clue-highlight"
            title="Key detail — click to add to Case Notes"
            onClick={(e) => {
              // If user highlighted custom text or clicked a glossary button inside, don't override
              if (window.getSelection()?.toString().trim()) return;
              if ((e.target as HTMLElement).closest('button')) return;
              e.stopPropagation();
              onClickHighlight(part);
            }}
          >
            <GlossaryText text={part} terms={terms} onSelectTerm={onSelectTerm} />
          </mark>
        );
      })}
    </>
  );
};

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
  focusScienceConceptId = null,
  onExploreConcepts,
  onLogTriageVitals,
  triageVitalsLogged = false,
}) => {
  const [draft, setDraft] = useState('');
  const [rationaleDraft, setRationaleDraft] = useState('');
  const [teamShelfOpen, setTeamShelfOpen] = useState(false);
  const [activeCapture, setActiveCapture] = useState<ActiveNoteCapture | null>(null);
  const [justLoggedId, setJustLoggedId] = useState<string | null>(null);
  const threadScrollRef = useRef<HTMLDivElement>(null);
  const dictation = useSpeechDictation();

  const visibleCast = CASE_CAST.filter((c) => c.minStage <= uiStage && !((caseFile.delivery?.companion===false||caseFile.case_id === 'pcp_005_uti') && c.id === 'mom_elena')).map((member) => {
    const contactForRole=caseFile.contacts.find(c=>c.id===member.id);
    if(caseFile.delivery && contactForRole && ['pharm_samir','rn_chloe'].includes(member.id)){
      return {...member,shortName:contactForRole.name,threadTitle:contactForRole.role+' · '+contactForRole.name,quickPrompts:contactForRole.suggested_prompts??[]};
    }
    const staff=caseFile.delivery?.staff[member.id];
    if(staff)return {...member,quickPrompts:staff.prompts};
    if(caseFile.case_id!=='pcp_001_otitis' && ['ma_jordan','icu_priya','attending_chen'].includes(member.id)){
      return {...member,quickPrompts:member.id==='attending_chen'?[{label:'Next step',question:'What evidence should I collect next?'},{label:'Review my plan',question:'What should I check before deciding on treatment?'}]:[{label:'Review observations',question:'What have you observed so far?'}]};
    }
    if (member.id === 'patient_leo' || member.id === 'mom_elena') {
      const contact = caseFile.contacts.find((c) => c.id === member.id);
      if (contact) {
        const firstName = contact.name.split(' ')[0];
        const shortLabel =
          member.id === 'patient_leo'
            ? `${firstName} (${caseFile.patient.age})`
            : `${contact.role.split('/')[0].trim().replace('Mother', 'Mom').replace('Father', 'Dad')} (${firstName})`;
        return {
          ...member,
          shortName: shortLabel,
          threadTitle: `${contact.role} · ${contact.name}`,
          quickPrompts:
            contact.suggested_prompts?.map((sp) => ({
              label: sp.label,
              question: sp.question,
            })) ?? [],
        };
      }
    }
    if (member.id === 'pharm_samir') {
      const contact = caseFile.contacts.find((c) => c.id === 'pharm_samir');
      if (contact?.suggested_prompts?.length) {
        return {
          ...member,
          quickPrompts: contact.suggested_prompts.map((sp) => ({
            label: sp.label,
            question: sp.question,
          })),
        };
      }
    }
    return member;
  });
  const activeMember =
    visibleCast.find((c) => c.id === activeCastId) ?? visibleCast[0];
  const messages = threads[activeMember.id] ?? [];

  useEffect(() => {
    const el = threadScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeMember.id, messages.length, isPaging]);

  // Clear open capture dock & stop active dictation when switching contacts
  useEffect(() => {
    setActiveCapture(null);
    dictation.stop();
    dictation.clearError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMember.id]);

  const activeRefresherCount = Object.values(playerState.skills).filter((s) =>
    Boolean(s.refresher_reason),
  ).length;
  const attendingNeedsAttention =
    activeRefresherCount > 0 ||
    Boolean(pendingRationaleGate) ||
    Boolean(pendingSecondOpinionTools);

  const otherContacts = visibleCast.filter((m) => m.id !== activeMember.id);
  const inlineAvatars = otherContacts.slice(0, 3);
  const overflowContacts = otherContacts.slice(3);
  const overflowHasJob = overflowContacts.some((m) =>
    activeJobs.some((j) => j.memberId === m.id),
  );

  // Suggested questions guidance fade (4 -> 2 -> 0)
  const rawPrompts = activeMember.quickPrompts ?? [];
  const visiblePrompts =
    activeMember.id === 'attending_chen'
      ? rawPrompts.slice(0, Math.max(1, scaffolding.maxSuggestedQuestions))
      : rawPrompts.slice(0, scaffolding.maxSuggestedQuestions);

  const activeJob = activeJobs.find((j) => j.memberId === activeMember.id);
  const enableGuidedHighlights = scaffolding.noteTakingMode === 'guided';

  const openCaptureFromText = (
    sourceId: string,
    rawText: string,
    suggestedSummary?: string,
    fromSelection = false,
  ) => {
    let initialDraft = '';
    if (fromSelection) {
      // User explicitly highlighted text — always populate their selected snippet!
      initialDraft = rawText;
    } else if (scaffolding.noteTakingMode === 'guided') {
      // Guided mode: pre-fill auto-suggested concise note (editable)
      initialDraft = suggestedSummary ?? rawText;
    } else if (scaffolding.noteTakingMode === 'fading') {
      // Tier 2 fading: pre-fill raw quote without auto-summarization so player distills it
      initialDraft = rawText;
    } else {
      // Tier 3 freeform: blank composer so player formulates in their own words
      initialDraft = '';
    }

    setActiveCapture({
      sourceId,
      draftText: initialDraft,
      suggestedSummary:
        scaffolding.noteTakingMode === 'guided' ? suggestedSummary : undefined,
      fromSelection,
    });
  };

  const handleTextSelectionInSource = (
    sourceId: string,
    suggestedSummary?: string,
  ) => {
    const selected = window.getSelection()?.toString().trim();
    if (selected && selected.length >= 4) {
      openCaptureFromText(sourceId, selected, suggestedSummary, true);
    }
  };

  const handleCommitCapture = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCapture) return;
    const cleaned = activeCapture.draftText.trim();
    if (!cleaned) return;
    onLogClue(cleaned);
    const id = activeCapture.sourceId;
    setActiveCapture(null);
    setJustLoggedId(id);
    window.setTimeout(() => {
      setJustLoggedId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    dictation.stop();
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

  const renderCaptureDock = (sourceId: string) => {
    if (!activeCapture || activeCapture.sourceId !== sourceId) return null;
    return (
      <form
        className="note-capture-dock"
        onSubmit={handleCommitCapture}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="note-capture-head">
          <span>
            {activeCapture.fromSelection
              ? 'Highlighted text → Add to Case Notes'
              : scaffolding.noteTakingMode === 'guided'
                ? 'Suggested Case Note (edit or save)'
                : scaffolding.noteTakingMode === 'fading'
                  ? 'Distill into your Case Notes'
                  : 'Write in your own words → Case Notes'}
          </span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            style={{ minBlockSize: '20px', padding: '0 0.25rem' }}
            aria-label="Cancel adding note"
            onClick={() => setActiveCapture(null)}
          >
            <X size={12} aria-hidden="true" />
          </button>
        </div>

        <div className="input-with-mic">
          <input
            type="text"
            className="text-input"
            placeholder="Formulate a concise note for Patient's Story…"
            value={activeCapture.draftText}
            onChange={(e) =>
              setActiveCapture((prev) =>
                prev ? { ...prev, draftText: e.target.value } : null,
              )
            }
            autoFocus
          />
          <DictationMicButton
            value={activeCapture.draftText}
            onChange={(nextText) =>
              setActiveCapture((prev) =>
                prev ? { ...prev, draftText: nextText } : null,
              )
            }
            ariaLabel="Dictate concise case note"
            compact
          />
        </div>

        <div className="note-capture-actions">
          {scaffolding.noteTakingMode === 'guided' &&
            activeCapture.suggestedSummary &&
            activeCapture.draftText !== activeCapture.suggestedSummary && (
              <button
                type="button"
                className="btn btn--sm"
                onClick={() =>
                  setActiveCapture((prev) =>
                    prev && prev.suggestedSummary
                      ? { ...prev, draftText: prev.suggestedSummary }
                      : prev,
                  )
                }
              >
                Use auto-suggestion
              </button>
            )}
          <button
            type="submit"
            className="btn btn--sm btn--primary"
            disabled={!activeCapture.draftText.trim()}
          >
            <NotebookPen size={12} aria-hidden="true" />
            <span>Add to Case Notes</span>
          </button>
        </div>
      </form>
    );
  };

  return (
    <section className="journal-panel" aria-label="Communications and Team">
      <div className="panel-ornate-header">
        <LeafSprig className="leaf-sprig--left" />
        <h2 className="panel-ornate-title">Communications &amp; Team</h2>
        <LeafSprig flip className="leaf-sprig--right" />
      </div>

      {/* Compact Single-Row Progressive-Disclosure Cast Bar (~44px tall) */}
      <div className="compact-cast-bar" role="group" aria-label="Switch conversation contact">
        <button
          type="button"
          className={`cast-pill-active ${
            activeMember.group === 'patient_family'
              ? 'cast-pill-active--family'
              : 'cast-pill-active--team'
          }`}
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

        {inlineAvatars.map((member) => {
          const isAlert =
            (member.id === 'attending_chen' && attendingNeedsAttention) ||
            activeJobs.some((j) => j.memberId === member.id);
          const groupClass =
            member.group === 'patient_family'
              ? 'cast-avatar-chip--family'
              : 'cast-avatar-chip--team';
          return (
            <button
              key={member.id}
              type="button"
              className={`cast-avatar-chip ${groupClass} ${
                isAlert ? 'cast-avatar-chip--alert' : ''
              }`}
              aria-label={`Switch to ${member.shortName} (${member.roleLine})`}
              title={`${member.shortName} · ${member.roleLine}`}
              onClick={() => {
                setTeamShelfOpen(false);
                onSelectCast(member.id);
              }}
            >
              <CharacterPortrait id={member.id} size={28} />
              <span className={getStatusDotClass(member)} aria-hidden="true" />
            </button>
          );
        })}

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

      {teamShelfOpen && visibleCast.length > 1 && (
        <div className="cast-overflow-shelf" role="group" aria-label="All case contacts">
          <div className="cast-shelf-section">
            <span className="cast-shelf-section-label cast-shelf-section-label--family">
              Patient &amp; Family (In Room)
            </span>
            <div className="cast-shelf-grid">
              {visibleCast
                .filter((m) => m.group === 'patient_family')
                .map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    className="cast-shelf-btn cast-shelf-btn--family"
                    aria-pressed={member.id === activeMember.id}
                    onClick={() => {
                      setTeamShelfOpen(false);
                      onSelectCast(member.id);
                    }}
                  >
                    <CharacterPortrait id={member.id} size={22} />
                    <span>{member.shortName}</span>
                    <span style={{ fontSize: '0.67rem', color: 'var(--ochre)' }}>
                      {member.statusLine}
                    </span>
                  </button>
                ))}
            </div>
          </div>

          <div className="cast-shelf-section">
            <span className="cast-shelf-section-label cast-shelf-section-label--team">
              Care Team &amp; Advisors
            </span>
            <div className="cast-shelf-grid">
              {visibleCast
                .filter((m) => m.group === 'care_team')
                .map((member) => {
                  const job = activeJobs.find((j) => j.memberId === member.id);
                  return (
                    <button
                      key={member.id}
                      type="button"
                      className="cast-shelf-btn cast-shelf-btn--team"
                      aria-pressed={member.id === activeMember.id}
                      onClick={() => {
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
          </div>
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
            <GlossaryText
              text={pendingRationaleGate.level_2_prompt}
              terms={caseFile.glossary_terms}
              onSelectTerm={onSelectTerm}
            />
          </label>
          <div className="textarea-with-mic">
            <textarea
              id="inline-rationale-input"
              className="text-area"
              style={{ minBlockSize: '50px' }}
              placeholder="Plain English passes! Link this check to the patient right now…"
              value={rationaleDraft}
              onChange={(e) => setRationaleDraft(e.target.value)}
              autoFocus
            />
            <DictationMicButton
              value={rationaleDraft}
              onChange={setRationaleDraft}
              ariaLabel="Dictate exam rationale"
              compact
            />
          </div>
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
              <GlossaryText
                text={rationaleError}
                terms={caseFile.glossary_terms}
                onSelectTerm={onSelectTerm}
              />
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
            <GlossaryText
              text={caseFile.case_id === 'pcp_002_strep' && !pendingSecondOpinionTools.includes('rapid_strep')
                ? 'Have you examined the throat and neck before finalizing the plan?'
                : caseFile.second_opinion_nudge.nudge_message}
              terms={caseFile.glossary_terms}
              onSelectTerm={onSelectTerm}
            />{' '}
            (Unchecked: <code>{pendingSecondOpinionTools.join(', ')}</code>)
          </p>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn--sm btn--primary"
              onClick={() => onSecondOpinionAction('back')}
            >
              Review missing check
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

      {/* Main Message Thread, Docked Science Tutor (Dr. Noor), or Off-Shift Read-Only Note */}
      {activeMember.id === 'science_noor' ? (
        <div className="science-tutor-docked">
          <SocraticScienceTutor key={caseFile.case_id} caseFile={caseFile}
            terms={caseFile.glossary_terms}
            scaffolding={scaffolding}
            focusConceptId={focusScienceConceptId}
            onSelectTerm={onSelectTerm}
            onRecordScienceConcepts={(conceptIds, depth) =>
              onExploreConcepts?.(conceptIds, depth)
            }
          />
        </div>
      ) : activeMember.availability === 'notes_only' ? (
        <>
          <div className="thread-scroll">
            <div
              className="static-note-card static-note-card--interactive"
              onMouseUp={() =>
                handleTextSelectionInSource(
                  'rn_chloe_note',
                  triageContact?.static_note ?? 'Triage note',
                )
              }
              onClick={(e) => {
                if (window.getSelection()?.toString().trim()) return;
                if ((e.target as HTMLElement).closest('button, form, input')) return;
                openCaptureFromText(
                  'rn_chloe_note',
                  triageContact?.static_note ?? '',
                  triageContact?.static_note ?? 'Triage note',
                  false,
                );
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                <p className="section-kicker" style={{ margin: 0 }}>
                  Static Handoff Note · {triageContact?.note_timestamp ?? '08:42 · Off Shift'}
                </p>
                {justLoggedId === 'rn_chloe_note' && (
                  <span style={{ fontSize: '0.7rem', color: 'var(--jade)', fontWeight: 700 }}>
                    ✓ Added to Notes
                  </span>
                )}
              </div>

              <p className="static-note-prose">
                <PassageAwareText
                  text={triageContact?.static_note ?? ''}
                  enableHighlights={enableGuidedHighlights}
                  terms={caseFile.glossary_terms}
                  onSelectTerm={onSelectTerm}
                  onClickHighlight={(phrase) =>
                    openCaptureFromText(
                      'rn_chloe_note',
                      phrase,
                      triageContact?.static_note ?? '',
                      true,
                    )
                  }
                />
              </p>
              {onLogTriageVitals &&
                /\b(bp|spo2|temp|°c|°f|bpm|afebrile|vitals?\s+are\s+normal)\b/i.test(
                  triageContact?.static_note ?? '',
                ) && (
                  <div style={{ marginBlockStart: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {triageVitalsLogged ? (
                      <span style={{ fontSize: '0.78rem', color: 'var(--jade)', fontWeight: 700 }}>
                        ✓ Triage Vitals Logged to Chart
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--sm btn--primary"
                        onClick={onLogTriageVitals}
                      >
                        Log Triage Vitals to Chart
                      </button>
                    )}
                  </div>
                )}

              <div style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>
                Click this note or highlight any phrase to add it to Living Case Notes.
              </div>

              {renderCaptureDock('rn_chloe_note')}
            </div>
          </div>
          <div className="locked-channel-bar">
            <Lock size={14} aria-hidden="true" />
            <span>
              <strong>Chloe Vance, RN</strong> is off shift — read-only note.
            </span>
          </div>
        </>
      ) : (
        <>
          <div ref={threadScrollRef} className="thread-scroll" aria-live="polite">
            {messages.map((msg) => {
              const isPlayer = msg.sender === 'player';
              const canCapture = !isPlayer && msg.sender !== 'system';
              const isCapturing = activeCapture?.sourceId === msg.id;
              const isJustLogged = justLoggedId === msg.id;
              const alreadyLoggedSuggested =
                Boolean(msg.clueTag) && loggedStoryClues.includes(msg.clueTag!);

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
                    } ${canCapture ? 'msg-bubble--clickable' : ''} ${
                      isCapturing ? 'msg-bubble--selected' : ''
                    }`}
                    onMouseUp={
                      canCapture
                        ? () => handleTextSelectionInSource(msg.id, msg.clueTag)
                        : undefined
                    }
                    onClick={
                      canCapture
                        ? (e) => {
                            if (window.getSelection()?.toString().trim()) return;
                            if ((e.target as HTMLElement).closest('button, form, input')) return;
                            if (isCapturing) {
                              setActiveCapture(null);
                            } else {
                              openCaptureFromText(msg.id, msg.text, msg.clueTag, false);
                            }
                          }
                        : undefined
                    }
                  >
                    <div className="msg-meta">
                      <span className="msg-author">{msg.authorName}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        {isJustLogged || alreadyLoggedSuggested ? (
                          <span style={{ fontSize: '0.66rem', color: 'var(--jade)', fontWeight: 700 }}>
                            <Check size={10} style={{ display: 'inline' }} aria-hidden="true" /> Noted
                          </span>
                        ) : canCapture ? (
                          <button
                            type="button"
                            className="bubble-log-trigger"
                            title="Add detail from this message to Case Notes"
                            aria-label={`Add note from ${msg.authorName}'s message`}
                            onClick={(e) => {
                              e.stopPropagation();
                              openCaptureFromText(msg.id, msg.text, msg.clueTag, false);
                            }}
                          >
                            <NotebookPen size={11} aria-hidden="true" />
                          </button>
                        ) : null}
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem' }}>
                          {msg.timestamp}
                        </span>
                      </span>
                    </div>

                    <div>
                      <PassageAwareText
                        text={msg.text}
                        enableHighlights={canCapture && enableGuidedHighlights}
                        terms={caseFile.glossary_terms}
                        onSelectTerm={onSelectTerm}
                        onClickHighlight={(phrase) =>
                          openCaptureFromText(msg.id, phrase, msg.clueTag, true)
                        }
                      />
                    </div>

                    {renderCaptureDock(msg.id)}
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

          {/* Reusable Channel Composer + Adaptive Prompt Chips */}
          <div className="thread-composer">
            {scaffolding.noteTakingMode !== 'freeform' && activeMember.id !== 'attending_chen' && (
              <div className="composer-hint-line">
                {scaffolding.noteTakingMode === 'guided'
                  ? 'Click any bubble or highlighted phrase—or highlight text—to add to Case Notes.'
                  : 'Highlight text or click a message bubble to distill it into Case Notes.'}
              </div>
            )}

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
              <button
                type="button"
                className={`btn btn--sm mic-dictate-btn${
                  dictation.isListening ? ' mic-dictate-btn--listening' : ''
                }`}
                aria-label={
                  dictation.isListening
                    ? 'Stop voice dictation'
                    : 'Dictate message with microphone'
                }
                aria-pressed={dictation.isListening}
                title={
                  dictation.isListening
                    ? 'Stop dictation'
                    : dictation.isSupported
                      ? 'Dictate into message box (edit before sending)'
                      : 'Voice dictation not supported in this browser'
                }
                disabled={isPaging}
                onClick={() => {
                  if (dictation.isListening) {
                    dictation.stop();
                  } else {
                    if (caseFile.case_id === 'pcp_005_uti') window.dispatchEvent(new Event('rounds:listen'));
                    dictation.start(draft, (nextText) => setDraft(nextText));
                  }
                }}
              >
                {dictation.isListening ? (
                  <Square size={12} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Mic size={15} aria-hidden="true" />
                )}
              </button>
              <button
                type="submit"
                className="btn btn--sm btn--primary"
                disabled={isPaging || !draft.trim()}
              >
                <Send size={13} aria-hidden="true" />
                <span>Send</span>
              </button>
            </form>

            {dictation.isListening && (
              <div className="dictation-status-line" role="status" aria-live="polite">
                Listening… speak naturally, then edit or tap Send.
              </div>
            )}
            {!dictation.isListening && dictation.error && (
              <div className="dictation-error-line" role="alert">
                {dictation.error}
              </div>
            )}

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
