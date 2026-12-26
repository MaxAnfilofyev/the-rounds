import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ClipboardList,
  Clock,
  FileText,
  Layers,
  MessageSquare,
  RotateCcw,
  Stethoscope,
  X,
} from 'lucide-react';
import case001Data from './data/cases/pcp_001_otitis.json';
import type {
  AttendingMessage,
  CaseContact,
  CaseFile,
  ChartFinding,
  ChatMessage,
  GlossaryTerm,
  PlayerState,
  SoapDraft,
  ToolMasteryGate,
} from './types/rounds';
import {
  flagSkillForRefresher,
  loadPlayerState,
  logGlossaryTerm,
  recordCompletedCase,
  recordSkillPractice,
  resetPlayerState,
  togglePinnedQuickTool,
} from './lib/playerState';
import {
  generateSocraticReply,
  resolveContactReply,
} from './lib/clinicalEngine';
import { auscultationSynth } from './lib/auscultationAudio';
import { BedsideViewTab } from './components/BedsideViewTab';
import { CommsPeopleTab } from './components/CommsPeopleTab';
import { OrderSetsTab } from './components/OrderSetsTab';
import { SoapNoteTab } from './components/SoapNoteTab';
import { SocraticAttendingPane } from './components/SocraticAttendingPane';
import { ToolExecutionModal } from './components/ToolExecutionModal';
import { DebriefModal } from './components/DebriefModal';
import { SkillTreeGlossaryModal } from './components/SkillTreeGlossaryModal';
import { ModalDialog } from './components/ModalDialog';

const CASE_FILE = case001Data as unknown as CaseFile;

type EhrTabId = 'bedside' | 'comms' | 'orders' | 'soap';

function buildInitialThreads(caseFile: CaseFile): Record<string, ChatMessage[]> {
  const initial: Record<string, ChatMessage[]> = {};
  for (const contact of caseFile.contacts) {
    if (contact.availability === 'notes_only') {
      initial[contact.id] = [];
    } else {
      initial[contact.id] = [
        {
          id: `greet-${contact.id}`,
          sender: contact.availability === 'text_page' ? 'system' : 'contact',
          authorName: contact.name,
          text: contact.greeting ?? '',
          timestamp: '09:00',
        },
      ];
    }
  }
  return initial;
}

function buildInitialSoap(): SoapDraft {
  return {
    subjectivePinned: [],
    subjectiveNotes: '',
    differentials: [],
    confidence: 'hunch',
    tieBreakerTest: '',
    planCategory: '',
    selectedRxIds: [],
    planNotes: '',
  };
}

function buildInitialAttendingMessages(): AttendingMessage[] {
  return [
    {
      id: 'att-welcome',
      sender: 'attending',
      tag: 'socratic',
      timestamp: '09:00',
      text: "Good morning, Marina. Room 2 is a fresh intake—Chloe's triage thermometer died before she went off shift, so the vital signs sheet is completely blank. Start by looking closely at Leo in Bedside View and checking who is available in Comms & People. What's the first objective clue you want on the chart?",
    },
  ];
}

function formatSimTime(minutesElapsed: number): string {
  const totalMins = 9 * 60 + minutesElapsed;
  const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mm = String(totalMins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function App() {
  const [playerState, setPlayerState] = useState<PlayerState>(() => loadPlayerState());

  // EHR Workspace Tabs
  const [activeTab, setActiveTab] = useState<EhrTabId>('bedside');

  // Fresh Intake Blank Case State
  const [minutesUsed, setMinutesUsed] = useState(0);
  const [measuredVitals, setMeasuredVitals] = useState<Record<string, string>>({});
  const [findings, setFindings] = useState<ChartFinding[]>([]);
  const [spottedCues, setSpottedCues] = useState<string[]>([]);

  // Multi-Contact Comms State
  const [activeContactId, setActiveContactId] = useState<string>(
    CASE_FILE.contacts[0].id,
  );
  const [threads, setThreads] = useState<Record<string, ChatMessage[]>>(() =>
    buildInitialThreads(CASE_FILE),
  );
  const [isPaging, setIsPaging] = useState(false);
  const [readTriageNote, setReadTriageNote] = useState(false);

  // SOAP Note Workspace State
  const [soapDraft, setSoapDraft] = useState<SoapDraft>(() => buildInitialSoap());

  // Socratic Attending State
  const [attendingMessages, setAttendingMessages] = useState<AttendingMessage[]>(
    () => buildInitialAttendingMessages(),
  );

  // Active Tool Modal, Glossaries, Skill Tree, Second-Opinion Nudge & Debrief
  const [activeToolGate, setActiveToolGate] = useState<ToolMasteryGate | null>(null);
  const [activeGlossaryTerm, setActiveGlossaryTerm] = useState<GlossaryTerm | null>(null);
  const [drawerState, setDrawerState] = useState<{
    open: boolean;
    tab: 'skills' | 'glossary';
  }>({ open: false, tab: 'skills' });
  const [secondOpinionOpen, setSecondOpinionOpen] = useState(false);
  const [debriefOpen, setDebriefOpen] = useState(false);
  const [missedCriticalTools, setMissedCriticalTools] = useState<string[]>([]);

  useEffect(() => {
    return () => {
      auscultationSynth.stop();
    };
  }, []);

  const appendAttending = (
    text: string,
    tag: AttendingMessage['tag'] = 'socratic',
    elapsed = minutesUsed,
  ) => {
    setAttendingMessages((prev) => [
      ...prev,
      {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'attending',
        tag,
        text,
        timestamp: formatSimTime(elapsed),
      },
    ]);
  };

  const handleSelectGlossaryTerm = (term: GlossaryTerm) => {
    setActiveGlossaryTerm(term);
    setPlayerState((prev) => logGlossaryTerm(prev, term));
  };

  const handleToggleCue = (cueId: string) => {
    setSpottedCues((prev) =>
      prev.includes(cueId) ? prev.filter((id) => id !== cueId) : [...prev, cueId],
    );
  };

  const handleCompleteTool = ({
    gate,
    passedRationale,
    matchedTerms,
    attendingNote,
  }: {
    gate: ToolMasteryGate;
    passedRationale: boolean;
    matchedTerms: string[];
    attendingNote: string;
  }) => {
    const alreadyDone = findings.some((f) => f.toolId === gate.tool_id);
    const nextMin = alreadyDone ? minutesUsed : minutesUsed + gate.time_cost_minutes;
    setMinutesUsed(nextMin);

    if (gate.vital_keys && gate.vital_keys.length > 0) {
      setMeasuredVitals((prev) => {
        const updated = { ...prev };
        for (const k of gate.vital_keys!) {
          if (CASE_FILE.patient.vitals[k]) {
            updated[k] = CASE_FILE.patient.vitals[k];
          }
        }
        return updated;
      });
    }

    if (!alreadyDone) {
      setFindings((prev) => [
        {
          toolId: gate.tool_id,
          label: gate.label,
          summary: gate.finding_summary,
          detail: gate.finding_detail,
          status: gate.status,
          measuredAtMin: nextMin,
        },
        ...prev,
      ]);

      setPlayerState((prev) =>
        recordSkillPractice(prev, gate.tool_id, {
          passedRationale,
          matchedTerms,
          thresholdCases: gate.mastery_threshold_cases,
        }),
      );
    }

    appendAttending(attendingNote, alreadyDone ? 'guidance' : 'mastery', nextMin);
    setActiveToolGate(null);
  };

  const handleRunWildGoose = (label: string, findingText: string, costMinutes: number) => {
    const nextMin = minutesUsed + costMinutes;
    setMinutesUsed(nextMin);
    setFindings((prev) => [
      {
        toolId: `wg-${Date.now()}`,
        label,
        summary: 'Normal / unrelated to ear complaint',
        detail: findingText,
        status: 'normal',
        measuredAtMin: nextMin,
        isWildGoose: true,
      },
      ...prev,
    ]);
    appendAttending(
      `You checked ${label} (+${costMinutes}m)—completely normal. In a busy clinic, notice how tangential checks nibble at your visit budget without shifting the differential.`,
      'socratic',
      nextMin,
    );
  };

  const handleSelectContact = (contactId: string) => {
    setActiveContactId(contactId);
    const contact = CASE_FILE.contacts.find((c) => c.id === contactId);
    if (contact?.availability === 'notes_only' && !readTriageNote) {
      setReadTriageNote(true);
    }
  };

  const handleSendContactMessage = (contact: CaseContact, text: string) => {
    const resolved = resolveContactReply(contact, text);
    const playerMsg: ChatMessage = {
      id: `p-${Date.now()}`,
      sender: 'player',
      authorName: 'Marina',
      text,
      timestamp: formatSimTime(minutesUsed),
    };

    setThreads((prev) => ({
      ...prev,
      [contact.id]: [...(prev[contact.id] ?? []), playerMsg],
    }));

    const deliverReply = () => {
      const nextMin = minutesUsed + resolved.timeCost;
      setMinutesUsed(nextMin);
      const replyMsg: ChatMessage = {
        id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        sender: 'contact',
        authorName: contact.name,
        text: resolved.reply,
        timestamp: formatSimTime(nextMin),
        clueTag: resolved.clueTag,
      };
      setThreads((prev) => ({
        ...prev,
        [contact.id]: [...(prev[contact.id] ?? []), replyMsg],
      }));
      setIsPaging(false);

      if (resolved.clueTag) {
        setPlayerState((prev) =>
          recordSkillPractice(prev, 'interview_timeline', {
            passedRationale: true,
            thresholdCases: 3,
          }),
        );
      }
    };

    if (contact.availability === 'text_page') {
      setIsPaging(true);
      window.setTimeout(deliverReply, 700);
    } else {
      deliverReply();
    }
  };

  const handlePinClue = (clue: string) => {
    setSoapDraft((prev) => {
      if (prev.subjectivePinned.includes(clue)) return prev;
      return {
        ...prev,
        subjectivePinned: [...prev.subjectivePinned, clue],
      };
    });
  };

  const handleAskAttending = (questionText: string) => {
    const talkedToMom = (threads['mom_elena'] ?? []).some((m) => m.sender === 'player');
    const talkedToPharm = (threads['pharm_samir'] ?? []).some((m) => m.sender === 'player');

    setAttendingMessages((prev) => [
      ...prev,
      {
        id: `p-att-${Date.now()}`,
        sender: 'player',
        text: questionText,
        timestamp: formatSimTime(minutesUsed),
      },
    ]);

    const reply = generateSocraticReply(CASE_FILE, questionText, {
      findings,
      pinnedClues: soapDraft.subjectivePinned,
      readTriageNote,
      talkedToMom,
      talkedToPharmacist: talkedToPharm,
      checkedCuesCount: spottedCues.length,
    });
    appendAttending(reply, 'socratic', minutesUsed);
  };

  const handleRequestNudge = () => {
    handleAskAttending('Can you nudge me on what to focus on next?');
  };

  const finalizeAndOpenDebrief = (skippedTools: string[]) => {
    setSecondOpinionOpen(false);
    setMissedCriticalTools(skippedTools);

    let updated = playerState;
    for (const toolId of skippedTools) {
      updated = flagSkillForRefresher(
        updated,
        toolId,
        `Skipped ${toolId} before signing Case #1 (${CASE_FILE.case_id}); re-verify rationale once to restore autonomy.`,
      );
    }

    const leading = soapDraft.differentials.find((d) => d.status === 'active');
    const diagnosisMatched = Boolean(
      leading &&
        (leading.condition.toLowerCase().includes('otitis media') ||
          leading.condition.toLowerCase().includes('aom')),
    );

    if (soapDraft.differentials.some((d) => d.status === 'ruled_out')) {
      updated = recordSkillPractice(updated, 'differential_ranking', {
        passedRationale: true,
      });
    }
    if (soapDraft.selectedRxIds.includes('rx_analgesia')) {
      updated = recordSkillPractice(updated, 'soap_plan_safety', {
        passedRationale: true,
      });
    }

    updated = recordCompletedCase(updated, {
      case_id: CASE_FILE.case_id,
      completed_at: new Date().toISOString(),
      diagnosis_matched: diagnosisMatched,
      missed_checks: skippedTools,
      minutes_used: minutesUsed,
    });
    setPlayerState(updated);

    if (skippedTools.length > 0) {
      appendAttending(
        `Before we wrap up: you finalized without performing ${skippedTools.join(' and ')}. I placed a quick 1-question refresher flag on ${skippedTools[0]}—no rank lost, just a quick calibration next time.`,
        'refresher',
        minutesUsed,
      );
    } else {
      appendAttending(
        `Strong, methodical fresh-intake workup, Marina. Let's walk through the two-panel physiological debrief together.`,
        'mastery',
        minutesUsed,
      );
    }

    setDebriefOpen(true);
  };

  const handleAttemptFinalize = () => {
    const performed = new Set(findings.map((f) => f.toolId));
    const missing: string[] = [];
    if (!performed.has(CASE_FILE.second_opinion_nudge.trigger_if_missed_tool)) {
      missing.push(CASE_FILE.second_opinion_nudge.trigger_if_missed_tool);
    }
    if (
      CASE_FILE.second_opinion_nudge.secondary_missed_tool &&
      !performed.has(CASE_FILE.second_opinion_nudge.secondary_missed_tool)
    ) {
      missing.push(CASE_FILE.second_opinion_nudge.secondary_missed_tool);
    }

    if (missing.length > 0) {
      setMissedCriticalTools(missing);
      setSecondOpinionOpen(true);
    } else {
      finalizeAndOpenDebrief([]);
    }
  };

  const handleRestartCase = () => {
    auscultationSynth.stop();
    setMinutesUsed(0);
    setMeasuredVitals({});
    setFindings([]);
    setSpottedCues([]);
    setThreads(buildInitialThreads(CASE_FILE));
    setSoapDraft(buildInitialSoap());
    setAttendingMessages(buildInitialAttendingMessages());
    setActiveContactId(CASE_FILE.contacts[0].id);
    setReadTriageNote(false);
    setMissedCriticalTools([]);
    setDebriefOpen(false);
    setActiveTab('bedside');
  };

  const handleSimulateDecay = (skillId: string) => {
    setPlayerState((prev) =>
      flagSkillForRefresher(
        prev,
        skillId,
        `Simulated spaced-review decay on ${skillId}: answer one patient-specific rationale prompt to restore full autonomy.`,
      ),
    );
    appendAttending(
      `Quick heads-up: I placed a clinical refresher flag on ${skillId} so you can test the 1-question explain-to-unlock loop in Bedside View.`,
      'refresher',
      minutesUsed,
    );
  };

  const handleResetPlayerState = () => {
    setPlayerState(resetPlayerState());
    setActiveGlossaryTerm(null);
  };

  const overSoftBudget = minutesUsed > CASE_FILE.budget.time_minutes;
  const activeRefresherCount = Object.values(playerState.skills).filter(
    (s) => Boolean(s.refresher_reason),
  ).length;

  return (
    <div className="rounds-shell">
      <a href="#ehr-main" className="skip-link visually-hidden">
        Skip to patient chart
      </a>

      {/* Calm Botanical Print-Journal Masthead */}
      <header className="masthead">
        <div className="masthead-brand">
          <h1 className="brand-title">The Rounds</h1>
          <span className="brand-tagline">
            From bedside observation to clinical judgment.
          </span>
        </div>

        <div className="masthead-meta" aria-label="Session status">
          <span className="meta-chip">
            Stage 1 · Primary Care (Solo)
          </span>
          <span
            className={`meta-chip meta-chip--mono ${
              overSoftBudget ? 'meta-chip--warn' : 'meta-chip--jade'
            }`}
            title="Soft simulated visit budget — never a stress countdown"
          >
            <Clock size={14} aria-hidden="true" />
            <span>
              {minutesUsed} / {CASE_FILE.budget.time_minutes} min
            </span>
          </span>
          {activeRefresherCount > 0 && (
            <span className="meta-chip meta-chip--warn">
              {activeRefresherCount} Refresher Active
            </span>
          )}
        </div>

        <div className="masthead-actions">
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => setDrawerState({ open: true, tab: 'skills' })}
          >
            <Layers size={14} aria-hidden="true" />
            <span>Skill Tree</span>
          </button>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => setDrawerState({ open: true, tab: 'glossary' })}
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>Glossary ({playerState.pocket_glossary.length})</span>
          </button>
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={handleRestartCase}
            title="Reset Case #1 chart to blank fresh intake"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset Case</span>
          </button>
        </div>
      </header>

      {/* Two-Pane Clinical Layout: Left Digital Case Folder (EHR) + Right Socratic Attending */}
      <div className="workspace-grid">
        <main id="ehr-main" className="folio-pane" tabIndex={-1}>
          {/* Patient Chart Banner */}
          <div className="case-banner">
            <div>
              <div className="case-banner-title-row">
                <h2 className="case-patient-name">
                  {CASE_FILE.patient.name}
                </h2>
                <span className="case-demographics">
                  {CASE_FILE.patient.age}y ({CASE_FILE.patient.pronouns}) · Case #1 ·{' '}
                  {CASE_FILE.case_id}
                </span>
              </div>
              <p className="case-chief-complaint">
                &ldquo;{CASE_FILE.patient.chief_complaint}&rdquo;
              </p>
            </div>

            <div className="case-entry-badge">
              <span className="entry-tag">Entry: fresh_intake</span>
              <span className="entry-sub">{CASE_FILE.subtitle}</span>
            </div>
          </div>

          {/* EHR Tab Navigation */}
          <div className="ehr-tablist" role="tablist" aria-label="Digital Case Folder">
            <button
              id="tab-bedside"
              role="tab"
              type="button"
              className="ehr-tab"
              aria-selected={activeTab === 'bedside'}
              aria-controls="panel-bedside"
              onClick={() => setActiveTab('bedside')}
            >
              <Stethoscope size={15} aria-hidden="true" />
              <span>Bedside View</span>
              <span className="tab-count">{findings.length}</span>
            </button>

            <button
              id="tab-comms"
              role="tab"
              type="button"
              className="ehr-tab"
              aria-selected={activeTab === 'comms'}
              aria-controls="panel-comms"
              onClick={() => setActiveTab('comms')}
            >
              <MessageSquare size={15} aria-hidden="true" />
              <span>Comms &amp; People</span>
              <span className="tab-count">{CASE_FILE.contacts.length}</span>
            </button>

            <button
              id="tab-orders"
              role="tab"
              type="button"
              className="ehr-tab"
              aria-selected={activeTab === 'orders'}
              aria-controls="panel-orders"
              onClick={() => setActiveTab('orders')}
            >
              <ClipboardList size={15} aria-hidden="true" />
              <span>Order Sets / CPOE</span>
            </button>

            <button
              id="tab-soap"
              role="tab"
              type="button"
              className="ehr-tab"
              aria-selected={activeTab === 'soap'}
              aria-controls="panel-soap"
              onClick={() => setActiveTab('soap')}
            >
              <FileText size={15} aria-hidden="true" />
              <span>SOAP Note</span>
              <span className="tab-count">
                {soapDraft.differentials.filter((d) => d.status === 'active').length}
              </span>
            </button>
          </div>

          {/* Active EHR Tab Panel */}
          <div
            id={`panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className="ehr-tabpanel"
          >
            {activeTab === 'bedside' && (
              <BedsideViewTab
                caseFile={CASE_FILE}
                playerState={playerState}
                measuredVitals={measuredVitals}
                findings={findings}
                spottedCues={spottedCues}
                onToggleCue={handleToggleCue}
                onSelectTool={(gate) => setActiveToolGate(gate)}
                onRunWildGoose={handleRunWildGoose}
                onSelectTerm={handleSelectGlossaryTerm}
              />
            )}

            {activeTab === 'comms' && (
              <CommsPeopleTab
                caseFile={CASE_FILE}
                activeContactId={activeContactId}
                onSelectContact={handleSelectContact}
                threads={threads}
                pinnedClues={soapDraft.subjectivePinned}
                isPaging={isPaging}
                onSendMessage={handleSendContactMessage}
                onPinClue={handlePinClue}
                onSelectTerm={handleSelectGlossaryTerm}
              />
            )}

            {activeTab === 'orders' && (
              <OrderSetsTab
                caseFile={CASE_FILE}
                playerState={playerState}
                onTogglePinTool={(toolId) =>
                  setPlayerState((prev) => togglePinnedQuickTool(prev, toolId))
                }
                onSelectTool={(gate) => {
                  setActiveTab('bedside');
                  setActiveToolGate(gate);
                }}
                onJumpToSoapPlan={() => setActiveTab('soap')}
              />
            )}

            {activeTab === 'soap' && (
              <SoapNoteTab
                caseFile={CASE_FILE}
                measuredVitals={measuredVitals}
                findings={findings}
                soapDraft={soapDraft}
                onChangeSoap={setSoapDraft}
                onAttemptFinalize={handleAttemptFinalize}
                onSelectTerm={handleSelectGlossaryTerm}
              />
            )}
          </div>
        </main>

        {/* Right Pane — Always-Available Socratic Attending */}
        <SocraticAttendingPane
          caseFile={CASE_FILE}
          messages={attendingMessages}
          onAskAttending={handleAskAttending}
          onRequestNudge={handleRequestNudge}
          onSelectTerm={handleSelectGlossaryTerm}
        />
      </div>

      {/* 1-Click Root-Word Terminology Popover */}
      {activeGlossaryTerm && (
        <div
          className="term-popover-card"
          role="region"
          aria-label={`Root-word definition for ${activeGlossaryTerm.term}`}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <strong
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '1.12rem',
                textTransform: 'capitalize',
                color: 'var(--ink)',
              }}
            >
              {activeGlossaryTerm.term}
            </strong>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              aria-label="Dismiss root-word tooltip"
              onClick={() => setActiveGlossaryTerm(null)}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
          <p style={{ margin: '0.35rem 0 0.45rem', fontSize: '0.86rem' }}>
            {activeGlossaryTerm.plain_english}
          </p>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              color: 'var(--jade)',
              fontWeight: 600,
            }}
          >
            {activeGlossaryTerm.roots}
          </div>
          <div style={{ marginBlockStart: '0.4rem', fontSize: '0.73rem', color: 'var(--ink-subtle)' }}>
            Logged automatically to your Pocket Glossary.
          </div>
        </div>
      )}

      {/* Tool Micro-Step & Explain-to-Unlock Mastery Modal */}
      <ToolExecutionModal
        open={Boolean(activeToolGate)}
        caseFile={CASE_FILE}
        gate={activeToolGate}
        skillState={
          activeToolGate ? playerState.skills[activeToolGate.tool_id] : undefined
        }
        alreadyDoneInCase={
          activeToolGate
            ? findings.some((f) => f.toolId === activeToolGate.tool_id)
            : false
        }
        onClose={() => setActiveToolGate(null)}
        onCompleteTool={handleCompleteTool}
        onSelectTerm={handleSelectGlossaryTerm}
      />

      {/* Non-Blocking Second-Opinion Safety Net */}
      <ModalDialog
        open={secondOpinionOpen}
        onClose={() => setSecondOpinionOpen(false)}
        title="Second-Opinion Safety Net"
        subtitle="Optional Attending pause before discharge — never locks your chart."
        footer={
          <>
            <button
              type="button"
              className="btn"
              onClick={() => finalizeAndOpenDebrief(missedCriticalTools)}
            >
              Proceed to Debrief Anyway
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setSecondOpinionOpen(false);
                setActiveTab('bedside');
              }}
            >
              Go Back to Bedside View
            </button>
          </>
        }
      >
        <div className="debrief-box debrief-box--ochre">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--ochre)', fontWeight: 700 }}>
            <AlertCircle size={18} aria-hidden="true" />
            <span>Dr. Maya Lin · Quick Pause</span>
          </div>
          <p style={{ margin: '0.45rem 0 0', fontSize: '0.93rem' }}>
            {CASE_FILE.second_opinion_nudge.nudge_message}
          </p>
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
            Unchecked low-cost items: <code>{missedCriticalTools.join(', ')}</code>. You can still discharge now if you choose, and we will flag a quick refresher for next time.
          </p>
        </div>
      </ModalDialog>

      {/* Two-Panel Deterministic Vector SVG Debrief Modal */}
      <DebriefModal
        open={debriefOpen}
        caseFile={CASE_FILE}
        findings={findings}
        soapDraft={soapDraft}
        minutesUsed={minutesUsed}
        missedCriticalTools={missedCriticalTools}
        onClose={() => setDebriefOpen(false)}
        onRestartCase={handleRestartCase}
        onSelectTerm={handleSelectGlossaryTerm}
      />

      {/* Skill Tree & Passive Pocket Glossary Modal */}
      <SkillTreeGlossaryModal
        open={drawerState.open}
        initialTab={drawerState.tab}
        playerState={playerState}
        onClose={() => setDrawerState((prev) => ({ ...prev, open: false }))}
        onSimulateDecay={handleSimulateDecay}
        onResetState={handleResetPlayerState}
      />
    </div>
  );
}

export default App;
