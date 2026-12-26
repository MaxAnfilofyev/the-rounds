import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  FileText,
  FlaskConical,
  MessageSquare,
  Stethoscope,
  TrendingUp,
  X,
} from 'lucide-react';
import case001Data from './data/cases/pcp_001_otitis.json';
import {
  TEAM_DELEGATION_ROSTER,
  UNIFIED_CATALOG,
  type CatalogItem,
  type TeamMemberChip,
} from './data/catalogItems';
import type {
  AttendingMessage,
  CaseContact,
  CaseFile,
  ChartFinding,
  ChatMessage,
  GlossaryTerm,
  OrderSetDefinition,
  PlayerState,
  SoapDraft,
  ToolMasteryGate,
} from './types/rounds';
import {
  addCustomOrderSet,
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
import { TopLedgerStrip, type UiStageTier } from './components/TopLedgerStrip';
import { BedsideViewTab } from './components/BedsideViewTab';
import { CommsPeopleTab } from './components/CommsPeopleTab';
import { LabsImagingTab } from './components/LabsImagingTab';
import { PriorRecordTab } from './components/PriorRecordTab';
import { SoapNoteTab } from './components/SoapNoteTab';
import { SocraticAttendingPane } from './components/SocraticAttendingPane';
import { HybridBottomDock } from './components/HybridBottomDock';
import { CatalogChestModal } from './components/CatalogChestModal';
import { ToolExecutionModal } from './components/ToolExecutionModal';
import { DebriefModal } from './components/DebriefModal';
import { SkillTreeGlossaryModal } from './components/SkillTreeGlossaryModal';
import { ModalDialog } from './components/ModalDialog';

const CASE_FILE = case001Data as unknown as CaseFile;

type EhrTabId = 'bedside' | 'comms' | 'labs' | 'trends' | 'soap';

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
      text: "Good morning, Marina. Room 2 is a fresh intake—Chloe's triage thermometer died before she went off shift, so the vital signs sheet is completely blank. Use your Bottom Hotbar (keys 1–5) to run bedside checks and check Comms & People for Leo's story. What's the first clue you want on the chart?",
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

  // Progressive disclosure tier (defaults to Case #1 Stage 1 PCP Solo)
  const [uiStage, setUiStage] = useState<UiStageTier>(1);

  // Center Stage Tabs & Collapsible Attending Rail
  const [activeTab, setActiveTab] = useState<EhrTabId>('bedside');
  const [railCollapsed, setRailCollapsed] = useState(false);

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

  // Bottom Dock Overlays & Stage 3-4 Delegation State
  const [catalogChestOpen, setCatalogChestOpen] = useState(false);
  const [orderSetsOpen, setOrderSetsOpen] = useState(false);
  const [activeDelegateId, setActiveDelegateId] = useState<string | null>(null);

  // Active Tool Modal, Glossary Popover, Skill Tree Modal, Second-Opinion & Debrief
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

  // Keep active tab valid when switching down progressive disclosure tiers
  const handleChangeUiStage = (nextStage: UiStageTier) => {
    setUiStage(nextStage);
    if (nextStage === 1) {
      setOrderSetsOpen(false);
      setActiveDelegateId(null);
      if (activeTab === 'labs' || activeTab === 'trends') {
        setActiveTab('bedside');
      }
    } else if (nextStage === 2) {
      setActiveDelegateId(null);
      if (activeTab === 'trends') {
        setActiveTab('bedside');
      }
    }
  };

  const appendAttending = useCallback(
    (
      text: string,
      tag: AttendingMessage['tag'] = 'socratic',
      elapsed?: number,
    ) => {
      setAttendingMessages((prev) => [
        ...prev,
        {
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sender: 'attending',
          tag,
          text,
          timestamp: formatSimTime(elapsed ?? minutesUsed),
        },
      ]);
    },
    [minutesUsed],
  );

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

  // Unified handler for clicking or key-pressing any Minecraft Hotbar / Catalog Chest item
  const handleActivateCatalogItem = useCallback(
    (item: CatalogItem) => {
      // 1. Core Stage 1 bedside tool -> open micro-step / mastery gate modal
      const gate = CASE_FILE.tool_mastery_gates.find((g) => g.tool_id === item.id);
      if (gate) {
        setActiveTab('bedside');
        setActiveToolGate(gate);
        return;
      }

      // 2. Rx formulary item -> toggle in SOAP Plan and focus SOAP
      if (item.category === 'rx' && item.rxId) {
        setSoapDraft((prev) => {
          const exists = prev.selectedRxIds.includes(item.rxId!);
          return {
            ...prev,
            planCategory: prev.planCategory || 'medication',
            selectedRxIds: exists
              ? prev.selectedRxIds
              : [...prev.selectedRxIds, item.rxId!],
          };
        });
        setActiveTab('soap');
        appendAttending(
          `Queued ${item.label} in your SOAP Plan. Make sure NKDA and Leo's weight (24.0 kg) are confirmed before signing.`,
          'guidance',
          minutesUsed,
        );
        return;
      }

      // 3. Stage 2+ Lab or Imaging order -> record result in Labs & Imaging tab
      if (item.orderResult) {
        const alreadyOrdered = findings.some((f) => f.toolId === item.id);
        const nextMin = alreadyOrdered ? minutesUsed : minutesUsed + item.timeCostMinutes;
        setMinutesUsed(nextMin);
        if (!alreadyOrdered) {
          setFindings((prev) => [
            {
              toolId: item.id,
              label: item.label,
              summary: item.orderResult!.summary,
              detail: item.orderResult!.detail,
              status: item.orderResult!.status,
              measuredAtMin: nextMin,
            },
            ...prev,
          ]);
        }
        if (uiStage >= 2) setActiveTab('labs');
        appendAttending(
          `${item.label} resulted (${item.orderResult.summary}). Ask yourself: did that order shift your differential compared to bedside otoscopy?`,
          'socratic',
          nextMin,
        );
      }
    },
    [appendAttending, findings, minutesUsed, uiStage],
  );

  const handleRunOrderSet = (name: string, itemIds: string[], timeCost: number) => {
    const nextMin = minutesUsed + timeCost;
    setMinutesUsed(nextMin);

    const addedLabels: string[] = [];
    const newVitals: Record<string, string> = {};
    const newFindings: ChartFinding[] = [];
    const newRxIds: string[] = [];

    for (const id of itemIds) {
      const gate = CASE_FILE.tool_mastery_gates.find((g) => g.tool_id === id);
      if (gate) {
        if (gate.vital_keys) {
          for (const vk of gate.vital_keys) {
            if (CASE_FILE.patient.vitals[vk]) newVitals[vk] = CASE_FILE.patient.vitals[vk];
          }
        }
        if (!findings.some((f) => f.toolId === gate.tool_id)) {
          newFindings.push({
            toolId: gate.tool_id,
            label: gate.label,
            summary: gate.finding_summary,
            detail: gate.finding_detail,
            status: gate.status,
            measuredAtMin: nextMin,
          });
          addedLabels.push(gate.label);
        }
      } else {
        const cat = UNIFIED_CATALOG.find((c) => c.id === id);
        if (cat?.rxId) {
          newRxIds.push(cat.rxId);
          addedLabels.push(cat.shortLabel);
        } else if (cat?.orderResult && !findings.some((f) => f.toolId === cat.id)) {
          newFindings.push({
            toolId: cat.id,
            label: cat.label,
            summary: cat.orderResult.summary,
            detail: cat.orderResult.detail,
            status: cat.orderResult.status,
            measuredAtMin: nextMin,
          });
          addedLabels.push(cat.shortLabel);
        }
      }
    }

    if (Object.keys(newVitals).length) {
      setMeasuredVitals((prev) => ({ ...prev, ...newVitals }));
    }
    if (newFindings.length) {
      setFindings((prev) => [...newFindings, ...prev]);
    }
    if (newRxIds.length) {
      setSoapDraft((prev) => ({
        ...prev,
        planCategory: prev.planCategory || 'medication',
        selectedRxIds: Array.from(new Set([...prev.selectedRxIds, ...newRxIds])),
      }));
    }

    setOrderSetsOpen(false);
    appendAttending(
      `Executed CPOE Order Set "${name}" (+${timeCost}m): ${
        addedLabels.length ? addedLabels.join(', ') : 'all items already on chart'
      }. Review every line carefully—bundled orders save time only when every item fits the patient.`,
      'guidance',
      nextMin,
    );
  };

  const handleSelectDelegate = (member: TeamMemberChip) => {
    const nextId = activeDelegateId === member.id ? null : member.id;
    setActiveDelegateId(nextId);
    if (nextId) {
      appendAttending(
        `${member.name} (${member.availabilityLabel}): ${member.caveat}`,
        member.availability === 'notes_only' ? 'refresher' : 'guidance',
        minutesUsed,
      );
    }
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
      `You checked ${label} (+${costMinutes}m)—completely normal. Notice how tangential checks gently consume visit minutes without shifting the differential.`,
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
      window.setTimeout(deliverReply, 650);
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
        `Before we wrap up: you finalized without performing ${skippedTools.join(' and ')}. I placed a gentle 1-question refresher flag on ${skippedTools[0]}—no rank lost, just a quick calibration next time.`,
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
    setOrderSetsOpen(false);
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
      `Quick heads-up: I placed a clinical refresher flag on ${skillId}. Notice the Top Strip decay pill lit up in ochre—click the hotbar slot to test the 1-question refresher.`,
      'refresher',
      minutesUsed,
    );
  };

  const activeRefresherCount = Object.values(playerState.skills).filter(
    (s) => Boolean(s.refresher_reason),
  ).length;

  const activeContact =
    CASE_FILE.contacts.find((c) => c.id === activeContactId) ?? CASE_FILE.contacts[0];
  const anchorContext =
    activeTab === 'bedside'
      ? `Bedside · ${Object.keys(measuredVitals).length}/6 vitals`
      : activeTab === 'comms'
        ? `Comms · ${activeContact.name}`
        : activeTab === 'labs'
          ? 'Labs & Imaging'
          : activeTab === 'trends'
            ? 'Prior Record · Handoff'
            : `SOAP Note · ${soapDraft.differentials.filter((d) => d.status === 'active').length} active dx`;

  const completedIds = new Set(findings.map((f) => f.toolId));
  const labImagingCount = findings.filter((f) =>
    UNIFIED_CATALOG.some(
      (c) => c.id === f.toolId && (c.category === 'labs' || c.category === 'imaging'),
    ),
  ).length;
  const showSecondOpinionInRail =
    activeTab === 'soap' &&
    (!completedIds.has('otoscope') || !completedIds.has('vitals_temp'));
  const activeDelegate =
    TEAM_DELEGATION_ROSTER.find((m) => m.id === activeDelegateId) ?? null;

  return (
    <div className="rounds-viewport">
      <a href="#ehr-main" className="skip-link visually-hidden">
        Skip to patient chart
      </a>

      {/* ZONE 1: Slim Top Strip (Context, Budget & Ledger Chrome) */}
      <TopLedgerStrip
        caseFile={CASE_FILE}
        uiStage={uiStage}
        onChangeUiStage={handleChangeUiStage}
        minutesUsed={minutesUsed}
        glossaryCount={playerState.pocket_glossary.length}
        activeRefresherCount={activeRefresherCount}
        onOpenGlossary={() => setDrawerState({ open: true, tab: 'glossary' })}
        onOpenSkillTree={() => setDrawerState({ open: true, tab: 'skills' })}
        onResetCase={handleRestartCase}
      />

      {/* ZONE 2 & ZONE 3: Center EHR Stage + Collapsible Right Attending Rail */}
      <div
        className={`stage-body ${railCollapsed ? 'stage-body--rail-collapsed' : ''}`}
      >
        <main id="ehr-main" className="folio-pane" tabIndex={-1}>
          {/* Compact Patient Header Strip */}
          <div className="chart-header">
            <div>
              <div className="chart-patient-line">
                <h2 className="case-patient-name">{CASE_FILE.patient.name}</h2>
                <span className="case-demographics">
                  {CASE_FILE.patient.age}y ({CASE_FILE.patient.pronouns}) · {CASE_FILE.case_id}
                </span>
              </div>
              <p className="case-chief-complaint">
                &ldquo;{CASE_FILE.patient.chief_complaint}&rdquo;
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              <span
                className={`meta-chip meta-chip--mono ${
                  measuredVitals.temp ? 'meta-chip--warn' : ''
                }`}
              >
                T: {measuredVitals.temp ? '38.6°C' : '—'}
              </span>
              <span
                className={`meta-chip meta-chip--mono ${
                  measuredVitals.bp ? 'meta-chip--jade' : ''
                }`}
              >
                BP: {measuredVitals.bp ? '98/62' : '—'}
              </span>
              <span
                className={`meta-chip meta-chip--mono ${
                  measuredVitals.weight ? 'meta-chip--jade' : ''
                }`}
              >
                Wt: {measuredVitals.weight ?? '—'}
              </span>
            </div>
          </div>

          {/* Progressive Disclosure Chart Tabs:
              Stage 1: Bedside, Comms, SOAP
              Stage 2: + Labs & Imaging
              Stage 3-4: + Trends / Handoff (Prior Record) */}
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
              <Stethoscope size={14} aria-hidden="true" />
              <span>Bedside</span>
              <span className="tab-count">{findings.length - labImagingCount}</span>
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
              <MessageSquare size={14} aria-hidden="true" />
              <span>Comms &amp; People</span>
              <span className="tab-count">{CASE_FILE.contacts.length}</span>
            </button>

            {uiStage >= 2 && (
              <button
                id="tab-labs"
                role="tab"
                type="button"
                className="ehr-tab"
                aria-selected={activeTab === 'labs'}
                aria-controls="panel-labs"
                onClick={() => setActiveTab('labs')}
              >
                <FlaskConical size={14} aria-hidden="true" />
                <span>Labs &amp; Imaging</span>
                <span className="tab-count">{labImagingCount}</span>
              </button>
            )}

            {uiStage >= 3 && (
              <button
                id="tab-trends"
                role="tab"
                type="button"
                className="ehr-tab"
                aria-selected={activeTab === 'trends'}
                aria-controls="panel-trends"
                onClick={() => setActiveTab('trends')}
              >
                <TrendingUp size={14} aria-hidden="true" />
                <span>Trends / Handoff</span>
              </button>
            )}

            <button
              id="tab-soap"
              role="tab"
              type="button"
              className="ehr-tab"
              aria-selected={activeTab === 'soap'}
              aria-controls="panel-soap"
              onClick={() => setActiveTab('soap')}
            >
              <FileText size={14} aria-hidden="true" />
              <span>SOAP Note</span>
              <span className="tab-count">
                {soapDraft.differentials.filter((d) => d.status === 'active').length}
              </span>
            </button>
          </div>

          {/* Active Center Stage Panel */}
          <div
            id={`panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className="ehr-tabpanel"
          >
            {activeTab === 'bedside' && (
              <BedsideViewTab
                caseFile={CASE_FILE}
                uiStage={uiStage}
                measuredVitals={measuredVitals}
                findings={findings}
                spottedCues={spottedCues}
                onToggleCue={handleToggleCue}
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

            {activeTab === 'labs' && uiStage >= 2 && (
              <LabsImagingTab
                caseFile={CASE_FILE}
                findings={findings}
                onOpenCatalogChest={() => setCatalogChestOpen(true)}
                onSelectTerm={handleSelectGlossaryTerm}
              />
            )}

            {activeTab === 'trends' && uiStage >= 3 && (
              <PriorRecordTab
                caseFile={CASE_FILE}
                measuredVitals={measuredVitals}
                onSelectTerm={handleSelectGlossaryTerm}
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

        {/* ZONE 3: Collapsible Socratic Attending Right Rail */}
        <SocraticAttendingPane
          caseFile={CASE_FILE}
          uiStage={uiStage}
          collapsed={railCollapsed}
          onToggleCollapse={() => setRailCollapsed((prev) => !prev)}
          anchorContext={anchorContext}
          showSecondOpinionBanner={showSecondOpinionInRail}
          activeDelegate={activeDelegate}
          activeRefresherCount={activeRefresherCount}
          messages={attendingMessages}
          onAskAttending={handleAskAttending}
          onRequestNudge={() =>
            handleAskAttending('Can you nudge me on what to focus on next?')
          }
          onSelectTerm={handleSelectGlossaryTerm}
          onJumpToBedside={() => setActiveTab('bedside')}
          onOpenSkillTree={() => setDrawerState({ open: true, tab: 'skills' })}
        />
      </div>

      {/* ZONE 4: Minecraft Hotbar × Civilization Command Bottom Dock */}
      <HybridBottomDock
        caseFile={CASE_FILE}
        uiStage={uiStage}
        playerState={playerState}
        findings={findings}
        selectedRxIds={soapDraft.selectedRxIds}
        activeDelegateId={activeDelegateId}
        orderSetsOpen={orderSetsOpen}
        onSelectDelegate={handleSelectDelegate}
        onActivateCatalogItem={handleActivateCatalogItem}
        onOpenCatalogChest={() => setCatalogChestOpen(true)}
        onToggleOrderSets={() => setOrderSetsOpen((prev) => !prev)}
        onRunOrderSet={handleRunOrderSet}
        onCreateCustomOrderSet={(setDef: OrderSetDefinition) =>
          setPlayerState((prev) => addCustomOrderSet(prev, setDef))
        }
      />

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
                fontSize: '1.1rem',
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
          <p style={{ margin: '0.3rem 0 0.4rem', fontSize: '0.84rem' }}>
            {activeGlossaryTerm.plain_english}
          </p>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.74rem',
              color: 'var(--jade)',
              fontWeight: 600,
            }}
          >
            {activeGlossaryTerm.roots}
          </div>
          <div style={{ marginBlockStart: '0.35rem', fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>
            Logged automatically to your Pocket Glossary.
          </div>
        </div>
      )}

      {/* Searchable Inventory Chest (Stage 2+ All Exams, Labs & Rx) */}
      <CatalogChestModal
        open={catalogChestOpen}
        playerState={playerState}
        completedIds={completedIds}
        selectedRxIds={soapDraft.selectedRxIds}
        onClose={() => setCatalogChestOpen(false)}
        onTogglePin={(itemId) =>
          setPlayerState((prev) => togglePinnedQuickTool(prev, itemId))
        }
        onActivateItem={handleActivateCatalogItem}
      />

      {/* Tool Micro-Step & Explain-to-Unlock Mastery Modal */}
      <ToolExecutionModal
        open={Boolean(activeToolGate)}
        caseFile={CASE_FILE}
        gate={activeToolGate}
        skillState={
          activeToolGate ? playerState.skills[activeToolGate.tool_id] : undefined
        }
        alreadyDoneInCase={
          activeToolGate ? completedIds.has(activeToolGate.tool_id) : false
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
          <p style={{ margin: '0.45rem 0 0', fontSize: '0.92rem' }}>
            {CASE_FILE.second_opinion_nudge.nudge_message}
          </p>
          <p style={{ margin: '0.45rem 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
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

      {/* Rounds Map / Skill Tree & Passive Pocket Glossary Modal */}
      <SkillTreeGlossaryModal
        open={drawerState.open}
        initialTab={drawerState.tab}
        playerState={playerState}
        onClose={() => setDrawerState((prev) => ({ ...prev, open: false }))}
        onSimulateDecay={handleSimulateDecay}
        onResetState={() => {
          setPlayerState(resetPlayerState());
          setActiveGlossaryTerm(null);
        }}
      />
    </div>
  );
}

export default App;
