import { Career } from './clinic/Career';
import { careFor, patientState } from './lib/patientState';
import { Journal } from './clinic/Journal';
import { familiarWords, independentSkills } from './lib/learning';
import { visitLessons, temperatureLesson } from './clinic/visitLessons';
import { ScienceSession, scienceSession } from './lib/scienceSession';
import { scienceFor } from './lib/caseScience';
import { lazy, Suspense } from 'react';
import { ModalDialog as Briefing } from './components/ModalDialog';
import { FollowUp } from './components/FollowUp';
import { findArea } from './lib/examViews';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  CASE_PRACTICE_STEPS,
  CASE_REGISTRY,
  CASE_SHORT_LABELS,
  PLAYABLE_CASE_IDS,
} from './data/caseRegistry';
import { UNIFIED_CATALOG, getCaseOrderResult, type CatalogItem } from './data/catalogItems';
import {
  buildUnifiedGlossary,
  detectMedicalTermsInText,
} from './data/medicalGlossary';
import type {
  CaseContact,
  CaseFile,
  ChartFinding,
  ConceptDepth,
  GlossaryTerm,
  OrderSetDefinition,
  PlayerState,
  ScaffoldingOverride,
  SoapDraft,
  ToolMasteryGate,
} from './types/rounds';
import {
  addCustomOrderSet,
  flagSkillForRefresher,
  getFadedTermKeys,
  loadPlayerState,
  isTeachingVisit,
  recordCompletedCase,
  recordConceptsBatch,
  recordInterpretationAssist,
  recordSkillPractice,
  recordTermLookup,
  recordTermUsage,
  resetPlayerState,
  savePlayerState,
  setScaffoldingOverride,
  togglePinnedQuickTool,
} from './lib/playerState';
import {
  auth,
  loadPlayerProgressFromFirestore,
  savePlayerProgressToFirestore,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  DEFAULT_AI_CONFIG,
  fetchAiConfig,
  requestAiContactReply,
  requestAiTermDefinition,
  saveAiConfig,
  type AiConfigStatus,
  type AiProviderId,
} from './lib/aiChatClient';
import { GlossaryMasteryContext } from './lib/glossaryMasteryContext';
import type { CaseDirectorRecommendation } from './lib/caseDirector';
import { computeScaffoldingProfile } from './lib/scaffolding';
import {
  evaluateToolRationale,
  generateSocraticReply,
  matchesCaseDiagnosis,
  resolveContactReply,
} from './lib/clinicalEngine';
import { auscultationSynth } from './lib/auscultationAudio';
import {
  TopLedgerStrip,
  type UiStageTier,
  type VisiblePatientIdentity,
} from './components/TopLedgerStrip';
import {
  CASE_CAST,
  CommunicationsTeamPanel,
  type ActiveDelegationJob,
  type CastMember,
  type UnifiedThreadMessage,
} from './components/CommunicationsTeamPanel';
import {
  ActiveViewPanel,
  type ActiveLensId,
} from './components/ActiveViewPanel';
import { LivingCaseNotesPanel } from './components/LivingCaseNotesPanel';
import { HybridBottomDock } from './components/HybridBottomDock';
import { CatalogChestModal } from './components/CatalogChestModal';
import {
  ImageLightbox,
  type LightboxImagePayload,
} from './components/ImageLightbox';
import { resolveCaseMediaUrl } from './lib/mediaRegistry';
import { ArrowLeft, Maximize2 } from 'lucide-react';
import { DebriefDeepDive } from './components/DebriefDeepDive';
import { ScienceMap, illustrations } from './components/ScienceMap';
import { DebriefSvgSchematic } from './components/DebriefSvgSchematic';
import { DebriefModal } from './components/DebriefModal';
import { SkillTreeGlossaryModal } from './components/SkillTreeGlossaryModal';
import { AdminAiSettingsModal } from './components/AdminAiSettingsModal';
import {
  WalkthroughModal,
  shouldAutoOpenWalkthrough,
} from './components/WalkthroughModal';
import { GlossaryTooltipPopover } from './components/GlossaryTooltipPopover';
import { SelectionExplainPill } from './components/SelectionExplainPill';
import { MobileNavBar, type MobilePaneId } from './components/MobileNavBar';
import { LeafSprig, type PortraitId } from './components/BotanicalVisuals';

const DEFAULT_CASE_ID = import.meta.env.MODE === 'adult' ? 'pcp_005_uti' : 'pcp_001_otitis';

function formatAttendingWelcome(
  targetCase: CaseFile,
  clinicianName?: string | null,
): string {
  const greeting = clinicianName ? `Good morning, ${clinicianName}.` : 'Good morning.';
  const ptContact = targetCase.contacts.find((c) => c.id === 'patient_leo');
  const cgContact = targetCase.contacts.find((c) => c.id === 'mom_elena');
  const ptFirst = ptContact?.name.split(' ')[0] ?? targetCase.patient.name.split(' ')[0];
  const cgLabel = cgContact
    ? `${cgContact.role.split('/')[0].trim().replace('Mother', 'Mom').replace('Father', 'Dad')} (${cgContact.name.split(' ')[0]})`
    : 'family';
  if(targetCase.delivery)return targetCase.delivery.staff.attending_chen.greeting;
  if (targetCase.case_id === 'pcp_005_uti') return greeting + ' Meet Hannah in Room 6. Take a focused history, examine her and decide which tests to order.';
  if (targetCase.case_id === 'pcp_002_strep') {
    return `${greeting} Room 3 is ready: ${ptFirst} (${targetCase.patient.age}) is here with a sore throat and fever. Vital Signs start blank. Talk with ${ptFirst} or ${cgLabel}, check her throat and temp, and notice your new Rapid Strep Swab in the bottom tray. Asking me anything costs zero visit time.`;
  }
  if (targetCase.case_id === 'pcp_001_otitis') {
    return `${greeting} Room 2 is a fresh intake—Chloe's triage thermometer battery died before she went off shift, so Vital Signs in Living Case Notes start blank. Talk with ${ptFirst} or ${cgLabel}, or equip a tool from your Bottom Hotbar (keys 1–5). Asking me anything costs zero visit time.`;
  }
  return `${greeting} You're seeing ${targetCase.patient.name} (${targetCase.title}). Start by gathering history from ${ptFirst} or ${cgLabel}, check vitals, and choose the focused exams you think are relevant. You can ask me for help with diagnosis or treatment without using any visit time.`;
}

function buildInitialThreads(
  targetCase: CaseFile,
  clinicianName?: string | null,
): Record<string, UnifiedThreadMessage[]> {
  const ptContact = targetCase.contacts.find((c) => c.id === 'patient_leo');
  const cgContact = targetCase.contacts.find((c) => c.id === 'mom_elena');
  const pharmContact = targetCase.contacts.find((c) => c.id === 'pharm_samir');
  const cgLabel = cgContact
    ? `${cgContact.role.split('/')[0].trim().replace('Mother', 'Mom').replace('Father', 'Dad')} (${cgContact.name.split(' ')[0]})`
    : 'Caregiver';
  return {
    attending_chen: [
      {
        id: `att-welcome-${targetCase.case_id}`,
        sender: 'contact',
        authorName: 'Dr. Chen',
        speakerPortrait: 'attending_chen',
        timestamp: '09:00',
        text: formatAttendingWelcome(targetCase, clinicianName),
      },
    ],
    patient_leo: [
      {
        id: `fam-pt-0-${targetCase.case_id}`,
        sender: 'contact',
        authorName: ptContact?.name.split(' ')[0] ?? targetCase.patient.name.split(' ')[0],
        speakerPortrait: 'patient_leo',
        timestamp: '09:00',
        text: ptContact?.greeting ?? 'Hi, thanks for seeing me today.',
      },
    ],
    mom_elena: [
      {
        id: `fam-cg-0-${targetCase.case_id}`,
        sender: 'contact',
        authorName: cgLabel,
        speakerPortrait: 'mom_elena',
        timestamp: '09:00',
        text: cgContact?.greeting ?? 'Thanks for fitting us in today.',
      },
    ],
    ma_jordan: [
      {
        id: 'ma-0',
        sender: 'contact',
        authorName: 'Nurse Jordan (MA)',
        speakerPortrait: 'ma_jordan',
        timestamp: '09:00',
        text: targetCase.delivery?.staff.ma_jordan.greeting ?? "I'm outside the exam room and available for delegated checks once unlocked.",
      },
    ],
    rn_chloe: [],
    pharm_samir: [
      {
        id: `pharm-0-${targetCase.case_id}`,
        sender: 'system',
        authorName: 'Clinic Pharmacy',
        speakerPortrait: 'pharm_samir',
        timestamp: '09:00',
        text:
          pharmContact?.greeting ??
          'On-call clinic pharmacist pager connected (2 simulated min turnaround). Ask about adult medication safety.',
      },
    ],
    icu_priya: [
      {
        id: 'icu-0',
        sender: 'contact',
        authorName: 'Priya, RN',
        speakerPortrait: 'icu_priya',
        timestamp: '09:00',
        text: targetCase.delivery?.staff.icu_priya.greeting ?? 'Standing by for parallel vital trends and repeat checks. Tap a delegation chip above to keep me working while you examine the patient.',
      },
    ],
  };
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

function formatSimTime(minutesElapsed: number): string {
  const totalMins = 9 * 60 + minutesElapsed;
  const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mm = String(totalMins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

const ACTIVE_SESSION_STORAGE_KEY = 'the_rounds_active_session_v2';

interface SavedMissionSession {
  activeCaseId: string;
  minutesUsed: number;
  measuredVitals: Record<string, string>;
  findings: ChartFinding[];
  recordedNoteIds: string[];
  spottedCues: string[];
  revealedInterpretations: string[];
  loggedFreeBedsideObs: boolean;
  discoveredIdentity: {
    name: boolean;
    age: boolean;
    sex_gender: boolean;
    chief_complaint: boolean;
  };
  threads: Record<string, UnifiedThreadMessage[]>;
  soapDraft: SoapDraft;
  coachedSteps: string[];
  activeCastId: PortraitId;
  activeLens: ActiveLensId;
  equippedToolId: string;
}

function loadSavedSession(): SavedMissionSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedMissionSession>;
    if (!parsed || typeof parsed.activeCaseId !== 'string' || !CASE_REGISTRY[parsed.activeCaseId]) {
      return null;
    }
    if (!parsed.threads || typeof parsed.threads !== 'object' || !parsed.soapDraft) {
      return null;
    }
    return {
      activeCaseId: parsed.activeCaseId,
      minutesUsed: typeof parsed.minutesUsed === 'number' ? parsed.minutesUsed : 0,
      measuredVitals:
        parsed.measuredVitals && typeof parsed.measuredVitals === 'object'
          ? parsed.measuredVitals
          : {},
      findings: Array.isArray(parsed.findings) ? parsed.findings : [],
      recordedNoteIds: Array.isArray(parsed.recordedNoteIds) ? parsed.recordedNoteIds : [],
      spottedCues: Array.isArray(parsed.spottedCues) ? parsed.spottedCues : [],
      revealedInterpretations: Array.isArray(parsed.revealedInterpretations)
        ? parsed.revealedInterpretations
        : [],
      loggedFreeBedsideObs: Boolean(parsed.loggedFreeBedsideObs),
      discoveredIdentity: parsed.discoveredIdentity ?? {
        name: false,
        age: false,
        sex_gender: false,
        chief_complaint: false,
      },
      threads: parsed.threads,
      soapDraft: parsed.soapDraft,
      coachedSteps: Array.isArray(parsed.coachedSteps) ? parsed.coachedSteps : [],
      activeCastId: (parsed.activeCastId as PortraitId) ?? 'patient_leo',
      activeLens: (parsed.activeLens as ActiveLensId) ?? 'bedside',
      equippedToolId:
        typeof parsed.equippedToolId === 'string' ? parsed.equippedToolId : 'otoscope',
    };
  } catch {
    return null;
  }
}

const Clinic = lazy(() => import('./clinic/Clinic').catch(() => ({
  default: function RoomUnavailable({ leave }: { leave: (message: string) => void }) {
    useEffect(() => { leave('The room could not load. Your visit continues in 2D.'); }, [leave]);
    return <></>;
  },
})));

export function App() {
  const initialSessionRef = useRef<SavedMissionSession | null | undefined>(undefined);
  if (initialSessionRef.current === undefined) {
    initialSessionRef.current = loadSavedSession();
  }
  const initialSession = initialSessionRef.current;

  const [playerState, setPlayerState] = useState<PlayerState>(() => loadPlayerState());
  const [activeCaseId, setActiveCaseId] = useState<string>(
    () => initialSession?.activeCaseId ?? DEFAULT_CASE_ID,
  );
  const [findings, setFindings] = useState<ChartFinding[]>(
    () => initialSession?.findings ?? [],
  );
  const [minutesUsed, setMinutesUsed] = useState(() => initialSession?.minutesUsed ?? 0);
  const baseline = CASE_REGISTRY[activeCaseId] ?? CASE_REGISTRY[DEFAULT_CASE_ID];
  const care = careFor(baseline);
  const CASE_FILE = useMemo(() => patientState(baseline, findings, minutesUsed), [baseline, findings, minutesUsed]);

  // Case setting tier (driven by active case)
  const uiStage = CASE_FILE.stage as UiStageTier;

  // Discovered patient demographics (for cases / difficulties where info starts unknown)
  const [discoveredIdentity, setDiscoveredIdentity] = useState(
    () =>
      initialSession?.discoveredIdentity ?? {
        name: false,
        age: false,
        sex_gender: false,
        chief_complaint: false,
      },
  );

  // Left Panel (Unified Communications & Team)
  const [activeCastId, setActiveCastId] = useState<PortraitId>(
    () => initialSession?.activeCastId ?? 'patient_leo',
  );
  const [threads, setThreads] = useState<Record<string, UnifiedThreadMessage[]>>(
    () => initialSession?.threads ?? buildInitialThreads(CASE_REGISTRY[DEFAULT_CASE_ID]),
  );
  const [isPaging, setIsPaging] = useState(false);
  const [activeJobs, setActiveJobs] = useState<ActiveDelegationJob[]>([]);

  // Center Panel (Competing Lenses + Equipped Bottom Dock Tool + Lightbox)
  const [activeLens, setActiveLens] = useState<ActiveLensId>(
    () => initialSession?.activeLens ?? 'bedside',
  );
  const [briefing, setBriefing] = useState(!initialSession?.minutesUsed);
  const [followUp, setFollowUp] = useState(false);
  const [examArea, setExamArea] = useState(CASE_FILE.delivery?.exam.area ?? (activeCaseId==='pcp_004_cellulitis'?'legs':''));
  const inspectArea = (area: string) => {
    setExamArea(area);
    setEquippedToolId('inspection_general');
    setActiveLens('focused');
    showExam();
  };
  const [equippedToolId, setEquippedToolId] = useState<string>(
    () => initialSession?.equippedToolId ?? 'otoscope',
  );
  const [lightboxImage, setLightboxImage] = useState<LightboxImagePayload | null>(null);

  // Active Mission State (persisted across browser refreshes; cleared only on explicit Replay/Switch)

  const [measuredVitals, setMeasuredVitals] = useState<Record<string, string>>(
    () => initialSession?.measuredVitals ?? {},
  );
  const [recordedNoteIds, setRecordedNoteIds] = useState<Set<string>>(
    () => new Set(initialSession?.recordedNoteIds ?? []),
  );
  const [spottedCues, setSpottedCues] = useState<string[]>(
    () => initialSession?.spottedCues ?? [],
  );
  const [revealedInterpretations, setRevealedInterpretations] = useState<Set<string>>(
    () => new Set(initialSession?.revealedInterpretations ?? []),
  );
  const [loggedFreeBedsideObs, setLoggedFreeBedsideObs] = useState(
    () => initialSession?.loggedFreeBedsideObs ?? false,
  );

  // Right Panel (Living Case Notes — Always Visible)
  const [soapDraft, setSoapDraft] = useState<SoapDraft>(
    () => initialSession?.soapDraft ?? buildInitialSoap(),
  );

  const [coachedSteps, setCoachedSteps] = useState<string[]>(initialSession?.coachedSteps ?? []);
  const markCoached = useCallback((id: string) => {
    setCoachedSteps(prev => prev.includes(id) ? prev : [...prev, id]);
  }, []);
  const askedPatient = !!threads.patient_leo?.some((message, i, messages) =>
    message.sender === 'player' && messages[i + 1]?.sender === 'contact');
  // Persist active mission session automatically on every change
  useEffect(() => {
    try {
      const payload: SavedMissionSession = {
        activeCaseId,
        minutesUsed,
        measuredVitals,
        findings,
        recordedNoteIds: Array.from(recordedNoteIds),
        spottedCues,
        revealedInterpretations: Array.from(revealedInterpretations),
        loggedFreeBedsideObs,
        discoveredIdentity,
        threads,
        soapDraft,
        coachedSteps,
        activeCastId,
        activeLens,
        equippedToolId,
      };
      window.localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [
    activeCaseId,
    minutesUsed,
    measuredVitals,
    findings,
    recordedNoteIds,
    spottedCues,
    revealedInterpretations,
    loggedFreeBedsideObs,
    discoveredIdentity,
    threads,
    soapDraft,
    coachedSteps,
    activeCastId,
    activeLens,
    equippedToolId,
  ]);

  // Non-modal inline Dr. Chen prompts (Explain-to-Unlock & Second-Opinion)
  const [pendingRationaleGate, setPendingRationaleGate] =
    useState<ToolMasteryGate | null>(null);
  const [rationaleError, setRationaleError] = useState<string | null>(null);
  const [pendingSecondOpinionTools, setPendingSecondOpinionTools] =
    useState<string[] | null>(null);

  // Secondary Overlays (Catalog Chest, Routine Bundles, Skill Tree, Glossary, Final Debrief)
  const [desk, setDesk] = useState<'tablet' | 'journal' | 'timeline' | 'anatomy' | 'catalog' | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [bundlesOpen, setBundlesOpen] = useState(false);
  const [activeGlossaryTerm, setActiveGlossaryTerm] = useState<GlossaryTerm | null>(null);
  const [termLoading, setTermLoading] = useState(false);
  const termLookupReqIdRef = useRef(0);
  const [drawerState, setDrawerState] = useState<{
    open: boolean;
    tab: 'skills' | 'roots';
  }>({ open: false, tab: 'skills' });
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiConfig, setAiConfig] = useState<AiConfigStatus>(DEFAULT_AI_CONFIG);
  const [aiSaving, setAiSaving] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsStandaloneBrowser, setNeedsStandaloneBrowser] = useState(false);
  const firestoreLoadedRef = useRef(false);
  const [debriefOpen, setDebriefOpen] = useState(false);
  const [expandDeepDiveOnOpen, setExpandDeepDiveOnOpen] = useState(false);
  const [focusScienceConceptId, setFocusScienceConceptId] = useState<string | null>(null);
  const [scienceDiagramMode, setScienceDiagramMode] = useState<'plate' | 'schematic'>('plate');
  const [walkthroughOpen, setWalkthroughOpen] = useState<boolean>(() =>
    shouldAutoOpenWalkthrough(),
  );
  const [missedCriticalTools, setMissedCriticalTools] = useState<string[]>([]);
  const [saveStatusText, setSaveStatusText] = useState<string | null>(null);
  const [mobilePane, changePane] = useState<MobilePaneId>('room');
  const [destination, setDestination] = useState<string | null>(null);
  const [immersive, setImmersive] = useState(false);
  const [scienceStart, setScienceStart] = useState(0);
  const [scienceOpen, setScienceOpen] = useState(false);
  const [earSide, setEarSide] = useState<'right' | 'left'>('right');
  const [sideExam, setSideExam] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const setMobilePane = useCallback((pane: MobilePaneId) => {
    setScienceOpen(false);
    setDesk(null);
    setSideExam(false);
    changePane(pane);
    setDrawer(true);
  }, []);
  const workspace = immersive ? desk ?? (drawer ? (scienceOpen ? 'science' : mobilePane) : '') : '';
  const canSplitExam = !!workspace && workspace !== 'room';
  const showExam = useCallback(() => {
    if (canSplitExam) setSideExam(true);
    else setMobilePane('room');
  }, [canSplitExam, setMobilePane]);
  const adult = import.meta.env.MODE === 'adult';
  const [practice, setPractice] = useState<'intro' | 'room' | 'off'>(() =>
    adult && !initialSession?.minutesUsed && !localStorage.getItem('rounds.firstVisit')
      ? 'intro' : 'off');
  const intro = practice === 'intro';
  const enterClinic = () => {
    setWalkthroughOpen(false);
    setBriefing(false);
    const intake = CASE_FILE.contacts.find((contact) => contact.availability === 'notes_only');
    if (intake?.static_note?.trim()) {
      handleSelectCast('rn_chloe');
      setMobilePane('talk');
    } else {
      setDrawer(false);
    }
    setImmersive(true);
  };
  useEffect(() => {
    if (!immersive) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) {
        if (sideExam) setSideExam(false);
        else if (desk) setDesk(null);
        else setDrawer(false);
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [immersive, sideExam, desk]);
  const [mobileToast, setMobileToast] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      auscultationSynth.stop();
    };
  }, []);

  const clinicianName = user?.displayName?.trim().split(/\s+/)[0] || null;
  const playerAuthorName = clinicianName ?? 'You';

  // Auth may settle after a case switch. Only update the matching visit's welcome.
  useEffect(() => {
    setThreads(prev => {
      const list = prev.attending_chen;
      const index = list?.findIndex(m => m.id === 'att-welcome-' + CASE_FILE.case_id) ?? -1;
      if (index < 0) return prev;
      const text = formatAttendingWelcome(CASE_FILE, clinicianName);
      if (list[index].text === text) return prev;
      const updated = [...list];
      updated[index] = { ...updated[index], text };
      return { ...prev, attending_chen: updated };
    });
  }, [CASE_FILE, clinicianName]);

  // Firebase Auth listener: only read Firestore progress & AI settings after sign-in
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        firestoreLoadedRef.current = false;
        setAiConfig(DEFAULT_AI_CONFIG);
        return;
      }

      try {
        const cloudState = await loadPlayerProgressFromFirestore(nextUser.uid);
        if (cloudState) {
          savePlayerState(cloudState);
          setPlayerState(cloudState);
        }
        firestoreLoadedRef.current = true;
      } catch (err) {
        console.warn('Could not load cloud progress yet:', err);
        firestoreLoadedRef.current = true;
      }

      try {
        const idToken = await nextUser.getIdToken();
        const cfg = await fetchAiConfig(idToken);
        setAiConfig(cfg);
      } catch {
        setAiConfig(DEFAULT_AI_CONFIG);
      }
    });
    return () => unsub();
  }, []);

  // Debounced cloud sync whenever signed-in player state changes
  useEffect(() => {
    if (!user || !firestoreLoadedRef.current) return;
    const timer = window.setTimeout(() => {
      void savePlayerProgressToFirestore(user.uid, playerState).catch((err) => {
        console.warn('Cloud progress sync skipped:', err);
      });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [playerState, user]);

  const scienceLesson = useMemo(() => scienceFor(CASE_FILE), [CASE_FILE]);
  const masteryContextValue = useMemo(
    () => ({
      familiar: familiarWords(playerState),
      fadedTerms: getFadedTermKeys(playerState),
      termMastery: playerState.term_mastery ?? {},
    }),
    [playerState],
  );

  // Compute adaptive clinical guidance profile (fades with stage & earned mastery)
  const scaffolding = computeScaffoldingProfile(uiStage, playerState);

  // Compute variable case-start patient identity (supports unknown name/age/sex/complaint per case difficulty)
  const baseKnown = CASE_FILE.patient.known_at_start ?? {
    name: true,
    age: true,
    sex_gender: true,
    chief_complaint: true,
  };
  const stageOverrides =
    uiStage === 1
      ? baseKnown
      : uiStage === 2
        ? { ...baseKnown, age: false, chief_complaint: false }
        : { name: false, age: false, sex_gender: false, chief_complaint: false };

  const nameKnown = stageOverrides.name || discoveredIdentity.name;
  const ageKnown = stageOverrides.age || discoveredIdentity.age;
  const sexKnown = stageOverrides.sex_gender || discoveredIdentity.sex_gender;
  const complaintKnown =
    stageOverrides.chief_complaint || discoveredIdentity.chief_complaint;

  const patientIdentity: VisiblePatientIdentity = {
    nameKnown,
    ageKnown,
    sexKnown,
    complaintKnown,
    nameDisplay: nameKnown
      ? CASE_FILE.patient.name
      : CASE_FILE.patient.unknown_placeholders?.name ?? 'Unidentified Patient',
    ageDisplay: ageKnown
      ? `Age ${CASE_FILE.patient.age}`
      : CASE_FILE.patient.unknown_placeholders?.age ?? 'Age Unknown',
    sexDisplay: sexKnown
      ? CASE_FILE.patient.sex_gender ?? CASE_FILE.patient.pronouns
      : CASE_FILE.patient.unknown_placeholders?.sex_gender ?? 'Sex Unknown',
    complaintDisplay: complaintKnown
      ? CASE_FILE.patient.chief_complaint
      : uiStage === 3
        ? 'Unresponsive / Unknown Arrival'
        : 'Unspecified intake',
  };

  const appendToThread = useCallback(
    (
      castId: PortraitId,
      msg: Omit<UnifiedThreadMessage, 'id' | 'timestamp'>,
      elapsed?: number,
    ) => {
      setThreads((prev) => ({
        ...prev,
        [castId]: [
          ...(prev[castId] ?? []),
          {
            ...msg,
            id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: formatSimTime(elapsed ?? minutesUsed),
          },
        ],
      }));
    },
    [minutesUsed],
  );

  const handleSelectGlossaryTerm = (term: GlossaryTerm) => {
    termLookupReqIdRef.current += 1;
    setTermLoading(false);
    setActiveGlossaryTerm(term);
    setPlayerState((prev) => recordTermLookup(prev, term));
  };

  const handleExplainSelection = async (
    selectedText: string,
    contextSnippet: string,
  ) => {
    const cleaned = selectedText.replace(/\s+/g, ' ').trim();
    if (!cleaned) return;
    const key = cleaned.toLowerCase();

    // 1) Check built-in + case glossary first (instant offline)
    const { lookupMap } = buildUnifiedGlossary(CASE_FILE.glossary_terms);
    const builtInMatch = lookupMap.get(key);
    if (builtInMatch) {
      handleSelectGlossaryTerm(builtInMatch);
      return;
    }

    // 2) Check cached AI definitions in localStorage
    const cacheKey = 'the_rounds_ai_terms_v1';
    let cache: Record<string, GlossaryTerm> = {};
    try {
      const raw = window.localStorage.getItem(cacheKey);
      if (raw) cache = JSON.parse(raw) as Record<string, GlossaryTerm>;
    } catch {
      cache = {};
    }
    if (cache[key]?.plain_english) {
      handleSelectGlossaryTerm(cache[key]);
      return;
    }

    // 3) Immediately open the card with loading state & instant reference links
    const reqId = (termLookupReqIdRef.current += 1);
    setActiveGlossaryTerm({
      term: cleaned,
      plain_english: '',
      roots: '',
    });
    setTermLoading(true);

    if (!user || aiConfig.provider === 'offline' || !aiConfig.hasApiKey) {
      if (termLookupReqIdRef.current !== reqId) return;
      setTermLoading(false);
      setActiveGlossaryTerm({
        term: cleaned,
        plain_english:
          'Sign in and add a Gemini or OpenAI key in AI Settings for instant on-the-fly explanations of any highlighted word—or explore the reference links below.',
        roots: '',
      });
      return;
    }

    try {
      const idToken = await user.getIdToken();
      const resp = await requestAiTermDefinition({
        idToken,
        term: cleaned,
        contextSnippet,
      });
      if (termLookupReqIdRef.current !== reqId) return;

      if (resp.mode === 'ai' && resp.plain_english) {
        const generated: GlossaryTerm = {
          term: cleaned,
          plain_english: resp.plain_english,
          roots: resp.roots ?? '',
        };
        try {
          cache[key] = generated;
          window.localStorage.setItem(cacheKey, JSON.stringify(cache));
        } catch {
          // Ignore storage quota errors
        }
        setTermLoading(false);
        setActiveGlossaryTerm(generated);
        setPlayerState((prev) => recordTermLookup(prev, generated));
        return;
      }
    } catch {
      // Fall through to helpful fallback below
    }

    if (termLookupReqIdRef.current !== reqId) return;
    setTermLoading(false);
    setActiveGlossaryTerm({
      term: cleaned,
      plain_english:
        'Could not fetch a live explanation right now—check the reference links below or try again.',
      roots: '',
    });
  };

  const handleSignIn = async () => {
    setAuthError(null);
    const result = await signInWithGoogle();
    if (result.error) {
      setAuthError(result.error);
      setNeedsStandaloneBrowser(result.needsStandaloneBrowser);
      setAiModalOpen(true);
      return null;
    }
    setNeedsStandaloneBrowser(false);
    return result.user;
  };

  const handleSignOut = async () => {
    await signOutUser();
    setAuthError(null);
    setNeedsStandaloneBrowser(false);
    setAiConfig(DEFAULT_AI_CONFIG);
  };

  const handleSaveAiConfig = async (payload: {
    provider: AiProviderId;
    model: string;
    apiKey?: string;
    clearKey?: boolean;
  }): Promise<string | null> => {
    if (!user) return 'Please sign in with Google first.';
    setAiSaving(true);
    try {
      const idToken = await user.getIdToken();
      const updated = await saveAiConfig(idToken, payload);
      setAiConfig(updated);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'Unable to save AI settings.';
    } finally {
      setAiSaving(false);
    }
  };

  const showMobileToast = useCallback((message: string) => {
    setMobileToast(message);
    window.setTimeout(() => {
      setMobileToast((curr) => (curr === message ? null : curr));
    }, 1800);
  }, []);

  const handleLogStoryClue = (clue: string) => {
    setSoapDraft((prev) => {
      if (prev.subjectivePinned.includes(clue)) return prev;
      return {
        ...prev,
        subjectivePinned: [...prev.subjectivePinned, clue],
      };
    });
    showMobileToast('Saved to Case Notes ✓');
  };

  const handleToggleCue = (cueId: string) => {
    setSpottedCues((prev) =>
      prev.includes(cueId) ? prev.filter((id) => id !== cueId) : [...prev, cueId],
    );
  };

  const handleRecordBedsideCues = () => {
    const selected = CASE_FILE.sensory_media.bedside_cues.filter((c) =>
      spottedCues.includes(c.id),
    );
    selected.forEach((c) =>
      handleLogStoryClue(`Bedside observation: ${c.label} — ${c.clinical_note}`),
    );
  };

  const handleLogFreeBedsideObservation = (observationText: string) => {
    const trimmed = observationText.trim();
    if (!trimmed) return;
    handleLogStoryClue(`Bedside observation: ${trimmed}`);
    if (!revealedInterpretations.has('bedside:cues') && !loggedFreeBedsideObs) {
      setLoggedFreeBedsideObs(true);
      setPlayerState((prev) => {
        const cur = prev.skills.inspection_general;
        if (!cur) return prev;
        const next: PlayerState = {
          ...prev,
          skills: {
            ...prev.skills,
            inspection_general: {
              ...cur,
              independent_exams: (cur.independent_exams ?? 0) + 1,
              last_practiced_at: new Date().toISOString(),
            },
          },
        };
        savePlayerState(next);
        return next;
      });
    }
  };

  const handleRequestInterpretation = useCallback(
    (
      toolId: string,
      revealKey: string,
      topicLabel: string,
      interpretationText: string,
    ) => {
      setRevealedInterpretations((prev) => {
        if (prev.has(revealKey)) return prev;
        const next = new Set(prev);
        next.add(revealKey);
        return next;
      });
      setPlayerState((prev) => recordInterpretationAssist(prev, toolId));
      setActiveCastId('attending_chen');
      appendToThread('attending_chen', {
        sender: 'player',
        authorName: playerAuthorName,
        text: `Dr. Chen, could you help me interpret ${topicLabel}?`,
      });
      appendToThread('attending_chen', {
        sender: 'contact',
        authorName: 'Dr. Chen',
        speakerPortrait: 'attending_chen',
        text: interpretationText,
      });
      showMobileToast('Dr. Chen added an interpretation in Talk');
    },
    [appendToThread, playerAuthorName, showMobileToast],
  );

  const commitToolFinding = useCallback(
    (
      gate: ToolMasteryGate,
      options: { passedRationale: boolean; matchedTerms: string[]; teachingNote: string },
    ) => {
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
        setRecordedNoteIds((prev) => new Set(prev).add(gate.tool_id));
        showMobileToast(`Recorded ${gate.label} ✓`);

        const usedAssist = Array.from(revealedInterpretations).some(
          (k) =>
            k.startsWith(`${gate.tool_id}:`) || k === `rationale:${gate.tool_id}`,
        );

        setPlayerState((prev) => {
          let next = recordSkillPractice(prev, gate.tool_id, {
            passedRationale: options.passedRationale,
            matchedTerms: options.matchedTerms,
            thresholdCases: gate.mastery_threshold_cases,
            usedInterpretationAssist: usedAssist || !options.passedRationale,
          });
          const toolConceptMap: Record<string, string[]> = {
            otoscope: ['tympanic_landmarks', 'eustachian_drainage'],
            vitals_temp: ['immune_pyrexia', 'antipyretic_masking'],
            vitals_bp: ['beta_lactam_pharmacology'],
            stethoscope: ['acoustic_impedance'],
          };
          const linkedConcepts = toolConceptMap[gate.tool_id];
          if (linkedConcepts) {
            next = recordConceptsBatch(
              next,
              linkedConcepts,
              options.matchedTerms.length > 0 ? 'applied' : 'intuition',
            );
          }
          return next;
        });
      }

      appendToThread(
        'attending_chen',
        {
          sender: 'contact',
          authorName: 'Dr. Chen',
          speakerPortrait: 'attending_chen',
          text: options.teachingNote,
          variant: alreadyDone ? 'normal' : 'mastery',
        },
        nextMin,
      );
    },
    [appendToThread, findings, minutesUsed, revealedInterpretations, showMobileToast],
  );

  const handlePerformAndRecordTool = (gate: ToolMasteryGate) => {
    const alreadyDone = findings.some((f) => f.toolId === gate.tool_id);
    const skill = playerState.skills[gate.tool_id];
    const teaching = isTeachingVisit(CASE_FILE.case_id) || immersive;
    const needsRationale =
      !teaching && !alreadyDone &&
      ((skill?.effective_level ?? 1) === 2 || Boolean(skill?.refresher_reason));

    if (needsRationale) {
      setPendingRationaleGate(gate);
      setRationaleError(null);
      setActiveCastId('attending_chen');
      setMobilePane('talk');
      return;
    }

    const explanation = isTeachingVisit(CASE_FILE.case_id) && gate.tool_id === 'vitals_temp'
      ? temperatureLesson(CASE_FILE)
      : undefined;
    commitToolFinding(gate, {
      passedRationale: !teaching,
      matchedTerms: [],
      teachingNote: explanation ?? (alreadyDone
        ? `Re-checked ${gate.label}: ${gate.finding_summary}.`
        : `Recorded ${gate.label} (${gate.finding_summary}) to Living Case Notes. ${gate.patient_specific_rationale}`),
    });
  };

  const handleSubmitRationale = (answer: string) => {
    if (!pendingRationaleGate) return;
    const evaluation = evaluateToolRationale(pendingRationaleGate, answer);
    if (!evaluation.passed) {
      setRationaleError(evaluation.feedback);
      return;
    }
    const gate = pendingRationaleGate;
    setPendingRationaleGate(null);
    setRationaleError(null);

    appendToThread('attending_chen', {
      sender: 'player',
      authorName: playerAuthorName,
      text: answer.trim(),
    });
    commitToolFinding(gate, {
      passedRationale: true,
      matchedTerms: evaluation.matchedClinicalTerms,
      teachingNote: `${evaluation.feedback} Recorded ${gate.label} (${gate.finding_summary}) to Living Case Notes.`,
    });
  };

  const handleEquipOrRunItem = useCallback(
    (item: CatalogItem) => {
      if(CASE_FILE.delivery&&!CASE_FILE.catalog_available.includes(item.id))return;
      const gate = CASE_FILE.tool_mastery_gates.find((g) => g.tool_id === item.id);
      if (gate) {
        setEquippedToolId(gate.tool_id);
        setActiveLens('focused');
        showExam();
        return;
      }

      if (item.category === 'rx' && item.rxId) {
        setSoapDraft((prev) => {
          const exists = prev.selectedRxIds.includes(item.rxId!);
          return {
            ...prev,
            planCategory:
              prev.planCategory ||
              (item.rxId === 'rx_watchful_safety' ? 'watchful_waiting' : 'medication'),
            selectedRxIds: exists
              ? prev.selectedRxIds
              : [...prev.selectedRxIds, item.rxId!],
          };
        });
        showMobileToast(`Added ${item.shortLabel} to Plan ✓`);
        appendToThread('attending_chen', {
          sender: 'contact',
          authorName: 'Dr. Chen',
          speakerPortrait: 'attending_chen',
          text: `Added ${item.shortLabel} to your Action Plan. Double-check allergies and measured weight before finishing.`,
        });
        return;
      }

      const resolvedResult = CASE_FILE.delivery ? CASE_FILE.delivery.orders[item.id] : getCaseOrderResult(activeCaseId, item);
      if (resolvedResult) {
        const alreadyOrdered = findings.some((f) => f.toolId === item.id);
        const nextMin = alreadyOrdered ? minutesUsed : minutesUsed + item.timeCostMinutes;
        setMinutesUsed(nextMin);
        if (!alreadyOrdered) {
          setFindings((prev) => [
            {
              toolId: item.id,
              label: item.label,
              summary: resolvedResult.summary,
              detail: resolvedResult.detail,
              status: resolvedResult.status,
              measuredAtMin: nextMin,
            },
            ...prev,
          ]);
        }
        setActiveLens('labs');
        setMobilePane('room');
        showMobileToast(`${item.shortLabel} result ready ✓`);
        appendToThread(
          'attending_chen',
          {
            sender: 'contact',
            authorName: 'Dr. Chen',
            speakerPortrait: 'attending_chen',
            text: `${item.label} returned: ${resolvedResult.summary}. How does this update your clinical assessment?`,
          },
          nextMin,
        );
      }
    },
    [activeCaseId, appendToThread, findings, minutesUsed, showMobileToast, showExam, setMobilePane],
  );

  const handleRunBundle = (name: string, itemIds: string[], timeCost: number) => {
    const nextMin = minutesUsed + timeCost;
    setMinutesUsed(nextMin);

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
        }
      } else {
        const cat = UNIFIED_CATALOG.find((c) => c.id === id);
        if (cat?.rxId) newRxIds.push(cat.rxId);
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

    setBundlesOpen(false);
    appendToThread(
      'attending_chen',
      {
        sender: 'contact',
        authorName: 'Dr. Chen',
        speakerPortrait: 'attending_chen',
        text: `Ran Routine Test Bundle "${name}" (+${timeCost}m) and logged findings directly into Living Case Notes.`,
      },
      nextMin,
    );
  };

  const handleRunDelegation = (
    member: CastMember,
    task: NonNullable<CastMember['delegateTasks']>[number],
  ) => {
    setActiveJobs((prev) => [
      ...prev,
      {
        taskId: task.id,
        memberId: member.id,
        label: task.label,
        remainingMin: task.durationMin,
      },
    ]);

    appendToThread(member.id, {
      sender: 'player',
      authorName: playerAuthorName,
      text: `Could you handle "${task.label}" while I continue my exam?`,
    });

    window.setTimeout(() => {
      const nextMin = minutesUsed + task.durationMin;
      setMinutesUsed(nextMin);
      setActiveJobs((prev) => prev.filter((j) => j.taskId !== task.id));

      const gate = CASE_FILE.tool_mastery_gates.find((g) => g.tool_id === task.skillId);
      if (gate) {
        if (gate.vital_keys) {
          setMeasuredVitals((prev) => {
            const copy = { ...prev };
            gate.vital_keys!.forEach((k) => {
              if (CASE_FILE.patient.vitals[k]) copy[k] = CASE_FILE.patient.vitals[k];
            });
            return copy;
          });
        }
        if (!findings.some((f) => f.toolId === gate.tool_id)) {
          setFindings((prev) => [
            {
              toolId: gate.tool_id,
              label: `${gate.label} (via ${member.shortName})`,
              summary: gate.finding_summary,
              detail: gate.finding_detail,
              status: gate.status,
              measuredAtMin: nextMin,
            },
            ...prev,
          ]);
        }
        appendToThread(
          member.id,
          {
            sender: 'contact',
            authorName: member.shortName,
            speakerPortrait: member.id,
            text: `Done! Logged "${gate.finding_summary}" straight into Living Case Notes.`,
          },
          nextMin,
        );
      } else {
        appendToThread(
          member.id,
          {
            sender: 'contact',
            authorName: member.shortName,
            speakerPortrait: member.id,
            text: 'No known drug allergies reported. Review current medicines and contraindications before prescribing.',
            clueTag: 'Pharmacy reviewed the allergy history',
          },
          nextMin,
        );
      }
    }, 950);
  };

  const handleSelectCast = (id: PortraitId) => {
    setActiveCastId(id);
    // Reading Chloe's triage note uncovers patient name & age if unknown
    if (id === 'rn_chloe') {
      setDiscoveredIdentity((prev) => ({ ...prev, name: true, age: true }));
    }
  };

  const buildChartSummary = () => {
    const fList = findings.map((f) => `${f.label}: ${f.summary}`).join('; ');
    const vList = Object.entries(measuredVitals)
      .map(([k, v]) => `${k}=${v}`)
      .join(', ');
    const clues = soapDraft.subjectivePinned.join('; ');
    return [
      `Patient: ${patientIdentity.nameDisplay} (${patientIdentity.ageDisplay}).`,
      vList ? `Vitals: ${vList}.` : 'Vitals: not yet recorded.',
      fList ? `Exam/Orders: ${fList}.` : 'Exam/Orders: none yet.',
      clues ? `Pinned clues: ${clues}.` : '',
    ]
      .filter(Boolean)
      .join(' ');
  };

  const tryAiReply = async (
    contact: CaseContact | null,
    member: CastMember,
    text: string,
    historySource: UnifiedThreadMessage[],
    fallbackPersona: string,
  ): Promise<string | null> => {
    const localPatient = import.meta.env.DEV && activeCaseId === 'pcp_005_uti' && adult && immersive && member.id === 'patient_leo';
    if (!localPatient && (!user || aiConfig.provider === 'offline' || !aiConfig.hasApiKey)) return null;
    try {
      const idToken = localPatient ? '' : await user!.getIdToken();
      const resp = await requestAiContactReply({
        localPatient,
        idToken,
        contactName: contact?.name ?? member.shortName,
        contactRole: contact?.role ?? member.roleLine,
        personaPrompt: contact?.persona_prompt ?? fallbackPersona,
        guardrails: contact
          ? {
              knows: contact.knows,
              does_not_know: contact.does_not_know,
              can_do: contact.can_do,
              cannot_do: contact.cannot_do,
              reliability: contact.reliability,
              language_register: contact.language_register,
              responsiveness: contact.responsiveness,
              terminology_expectation: contact.terminology_expectation,
              disclosure_by_stage: contact.disclosure_by_stage,
            }
          : {
              language_register: member.id === 'attending_chen' ? 'clinical' : 'lay',
              responsiveness: 'responsive',
            },
        uiStage,
        guidanceMode: scaffolding.noteTakingMode,
        clinicianName: clinicianName ?? undefined,
        chartSummary: buildChartSummary(),
        history: historySource.slice(-8).map((m) => ({
          sender: m.sender,
          text: m.text,
        })),
        userMessage: text,
      });
      if (resp.mode === 'ai' && resp.reply) return resp.reply;
      return null;
    } catch {
      return null;
    }
  };

  const handleSendCastMessage = (member: CastMember, text: string) => {
    const usedTerms = detectMedicalTermsInText(text, CASE_FILE.glossary_terms);
    if (usedTerms.length > 0) {
      setPlayerState((prev) => recordTermUsage(prev, usedTerms));
    }

    if (adult && member.id === 'patient_leo') window.dispatchEvent(new Event('rounds:listen'));
    const priorHistory = threads[member.id] ?? [];
    appendToThread(member.id, {
      sender: 'player',
      authorName: playerAuthorName,
      text,
    });

    if (member.id==='patient_leo' && /\b(i('m| am|’m) (here|with you)|you('re| are|’re) safe|take your time|we('ll| will|’ll) (help|go slowly)|i understand|that sounds (hard|scary))\b/i.test(text)) {
      setFindings(prev=>prev.some(f=>f.toolId==='care:calm')?prev:[{toolId:'care:calm',label:'Reassurance',summary:'Patient feels supported.',detail:text,status:'info',measuredAtMin:minutesUsed},...prev]);
      appendToThread(member.id,{sender:'contact',authorName:member.shortName,text:'Thank you. That helps me feel less nervous.'});
      return;
    }
    if (care?.effect==='inhaler' && member.id==='patient_leo' && parseFloat(CASE_FILE.patient.vitals.rr)>28 && /better|feel|breath|worse|help|how are/i.test(text)) {
      appendToThread(member.id,{sender:'contact',authorName:member.shortName,text:'I need … a moment. Breathing is getting harder.'});
      return;
    }
    if (care && findings.some(f=>f.toolId===care.checked) && member.id === 'patient_leo' && /\b(how (are you|do you feel|is your breathing)|any better|did (it|that) help|breathing now|feel now|feeling now|how does .*feel|how.*since|still hurt)\b/i.test(text)) {
      appendToThread(member.id,{sender:'contact',authorName:member.shortName,text:care.response});
      return;
    }
    if (care?.pain !== undefined && CASE_FILE !== baseline && member.id === 'patient_leo' &&
        /pain.*(scale|now|rate|number)|rate.*pain|out of (ten|10)/i.test(text)) {
      appendToThread(member.id,{sender:'contact',authorName:member.shortName,text:'About '+care.pain+' out of ten now.'});
      return;
    }
    if (adult && immersive && member.id === 'patient_leo' && !/\b(don't|do not|can't|cannot|when|pain|hurt|worse|better)\b/i.test(text)) {
      const permission = CASE_FILE.sensory_media.abdominal_exam?.consent;
      if (permission && /\b(okay|ok|alright|all right|permission|mind|may i|can i|could i)\b/i.test(text)
          && /\b(examin\w*|check\w*|feel\w*|press\w*|palpat\w*|touch\w*)\b/i.test(text)
          && /\b(abdomen|abdominal|tummy|stomach|belly|flanks?)\b/i.test(text)) {
        appendToThread(member.id,{sender:'contact',authorName:member.shortName,text:permission});
        return;
      }
      const side = text.match(/\b(?:lie|lay|turn|roll|flip|go)\b.*\b(left|right)\b/i);
      const pose = /\b(?:raise|lift|put|hold)\b.*\b(?:arms?|hands?)\b|\b(?:hands|arms) up\b/i.test(text) && !/\bdown\b/i.test(text) ? 'Raise arms'
        : /\b(?:lower|relax)\b.*\barms?\b|\b(?:arms?|hands?) down\b/i.test(text) ? 'Lower arms'
        : side ? (side[1].toLowerCase()==='left'?'Lie on left side':'Lie on right side')
        : /\b(?:lie|lay|turn|roll|flip|go)\b.*\b(?:stomach|belly|front|face down|prone)\b/i.test(text) ? 'Lie on stomach'
        : /\b(?:lie|lay|turn|roll)\b.*\b(?:back|down|supine)\b/i.test(text) ? 'Lie on back'
        : /\b(?:stand up|please stand|you stand|get up)\b/i.test(text) || /^stand[.!]?$/i.test(text.trim()) ? 'Stand'
        : /\bsit\b/i.test(text) ? 'Sit' : '';
      if (pose) {
        window.dispatchEvent(new CustomEvent('rounds:pose',{detail:pose}));
        appendToThread(member.id,{sender:'contact',authorName:member.shortName,text:'Okay, I can do that.'});
        return;
      }
    }
    const requested = findArea(text);
    if (!(adult && immersive) && member.id === 'patient_leo' && requested && /\b(inspect|examine|look (?:at|inside|in)|check|palpate|show me|open your mouth|say ah+)/i.test(text)) {
      inspectArea(requested);
      appendToThread(member.id, { sender: 'contact', authorName: member.shortName, text: 'Okay.' });
      return;
    }
    if (member.id === 'attending_chen') {
      const talkedToMom = (threads.mom_elena ?? []).some(
        (m) => m.sender === 'player',
      );
      const talkedToPharm = (threads.pharm_samir ?? []).some(
        (m) => m.sender === 'player',
      );
      const fallbackReply = generateSocraticReply(CASE_FILE, text, {
        findings,
        pinnedClues: soapDraft.subjectivePinned,
        readTriageNote: true,
        talkedToMom,
        talkedToPharmacist: talkedToPharm,
        checkedCuesCount: spottedCues.length,
      });

      void (async () => {
        const aiReply = await tryAiReply(
          null,
          member,
          text,
          priorHistory,
          CASE_FILE.delivery?.staff.attending_chen.persona ?? 'Warm, calm Socratic attending physician Dr. Chen. Never spoil the diagnosis before the clinician examines the patient. Keep guidance concise and grounded in what is actually recorded in the chart.',
        );
        appendToThread('attending_chen', {
          sender: 'contact',
          authorName: 'Dr. Chen',
          speakerPortrait: 'attending_chen',
          text: aiReply ?? fallbackReply,
        });
      })();
      return;
    }

    if (member.id === 'patient_leo' || member.id === 'mom_elena') {
      setDiscoveredIdentity({
        name: true,
        age: true,
        sex_gender: true,
        chief_complaint: true,
      });

      const speaker = CASE_FILE.contacts.find((c) => c.id === member.id)!;
      const authorName =
        member.id === 'mom_elena'
          ? `${speaker.role.split('/')[0].trim().replace('Mother', 'Mom').replace('Father', 'Dad')} (${speaker.name.split(' ')[0]})`
          : speaker.name.split(' ')[0];
      const resolved = resolveContactReply(speaker, text, uiStage);
      const nextMin = minutesUsed + resolved.timeCost;
      setMinutesUsed(nextMin);

      if (resolved.clueTag) {
        setPlayerState((prev) =>
          recordSkillPractice(prev, 'interview_timeline', {
            passedRationale: true,
            thresholdCases: 3,
          }),
        );
      }

      void (async () => {
        const aiReply = await tryAiReply(
          speaker,
          member,
          text,
          priorHistory,
          speaker.persona_prompt ?? '',
        );
        appendToThread(
          member.id,
          {
            sender: 'contact',
            authorName,
            speakerPortrait: member.id,
            text: member.id==='patient_leo' && care?.effect==='inhaler' && parseFloat(CASE_FILE.patient.vitals.rr)>28 ?
              'Give me … a second. '+(aiReply ?? resolved.reply).split(/(?<=[.!?]) /)[0] :
              member.id==='patient_leo' && priorHistory.filter(m=>m.sender==='player').length%3===1 &&
              !findings.some(f=>f.toolId===care?.checked) ?
              ((['pcp_003_asthma','pcp_007_pneumonia'].includes(activeCaseId)?'Sorry … I needed to cough. ':
                activeCaseId==='pcp_001_otitis'?'Excuse me … I sneezed. ':'')+(aiReply ?? resolved.reply)) : aiReply ?? resolved.reply,
            clueTag: resolved.clueTag,
          },
          nextMin,
        );
      })();
      return;
    }

    if (member.id === 'pharm_samir') {
      const pharmContact = CASE_FILE.contacts.find((c) => c.id === 'pharm_samir')!;
      const resolved = resolveContactReply(pharmContact, text, uiStage);
      setIsPaging(true);
      void (async () => {
        const aiReply = await tryAiReply(
          pharmContact,
          member,
          text,
          priorHistory,
          pharmContact.persona_prompt ?? '',
        );
        window.setTimeout(() => {
          const nextMin = minutesUsed + resolved.timeCost;
          setMinutesUsed(nextMin);
          setIsPaging(false);
          appendToThread(
            'pharm_samir',
            {
              sender: 'contact',
              authorName: pharmContact.name,
              speakerPortrait: 'pharm_samir',
              text: member.id==='patient_leo' && care?.effect==='inhaler' && parseFloat(CASE_FILE.patient.vitals.rr)>28 ?
              'Give me … a second. '+(aiReply ?? resolved.reply).split(/(?<=[.!?]) /)[0] :
              member.id==='patient_leo' && priorHistory.filter(m=>m.sender==='player').length%3===1 &&
              !findings.some(f=>f.toolId===care?.checked) ?
              ((['pcp_003_asthma','pcp_007_pneumonia'].includes(activeCaseId)?'Sorry … I needed to cough. ':
                activeCaseId==='pcp_001_otitis'?'Excuse me … I sneezed. ':'')+(aiReply ?? resolved.reply)) : aiReply ?? resolved.reply,
              clueTag: resolved.clueTag,
            },
            nextMin,
          );
        }, aiReply ? 150 : 650);
      })();
      return;
    }

    const nextMin = minutesUsed + 1;
    setMinutesUsed(nextMin);
    const configuredStaff=CASE_FILE.delivery?.staff[member.id];
    const defaultStaffReply = configuredStaff?.fallback ?? (activeCaseId!=='pcp_001_otitis'?'Which observation or recorded measurement would you like me to check?':
      member.id === 'ma_jordan'
        ? 'Leah was quiet and leaning toward her right side when I brought her back. Tap any unlocked delegation chip above if you want me to run basic checks.'
        : 'Fever is breaking back through four hours after 5 a.m. ibuprofen while pulse and breathing stay stable. Ready to run parallel checks.');

    void (async () => {
      const aiReply = await tryAiReply(
        null,
        member,
        text,
        priorHistory,
        configuredStaff?.persona ?? (member.id === 'ma_jordan'
          ? 'Helpful Medical Assistant Jordan. Can observe posture and run delegated basic vitals. Cannot diagnose or prescribe.'
          : 'Experienced ICU/ER nurse Priya. Concise, clinical, tracks trends and executes delegated checks. Cannot diagnose for the clinician.'),
      );
      appendToThread(
        member.id,
        {
          sender: 'contact',
          authorName: member.shortName,
          speakerPortrait: member.id,
          text: aiReply ?? defaultStaffReply,
        },
        nextMin,
      );
    })();
  };

  const handleRunWildGoose = (label: string, findingText: string, costMin: number) => {
    const nextMin = minutesUsed + costMin;
    setMinutesUsed(nextMin);
    setFindings((prev) => [
      {
        toolId: `wg-${Date.now()}`,
        label,
        summary: findingText,
        detail: findingText,
        status: 'normal',
        measuredAtMin: nextMin,
        isWildGoose: true,
      },
      ...prev,
    ]);
    appendToThread(
      'attending_chen',
      {
        sender: 'contact',
        authorName: 'Dr. Chen',
        speakerPortrait: 'attending_chen',
        text: `Checked ${label} (+${costMin}m)—reassuringly normal. Keep an eye on visit time when exploring low-yield systems.`,
      },
      nextMin,
    );
  };

  const practiceReview = () => visitLessons(CASE_FILE, soapDraft, findings, askedPatient)
    .filter(l => l.id !== 'finish' && l.id !== 'review')
    .map(l => ({ id: l.id, skill: l.skill, done: l.done, assisted: coachedSteps.includes(l.id) }));
  const saveLearning = (change: Partial<typeof playerState>) => {
    setPlayerState(prev => {
      const next = { ...prev, ...change };
      savePlayerState(next);
      return next;
    });
  };
  const learnConcept = (concept: string) => {
    saveLearning({ learnedConcepts: [...new Set([...(playerState.learnedConcepts ?? []), concept])] });
  };
  const finalizeAndOpenDebrief = (pending: string[]) => {
    const skippedTools = pending.filter(id => !findings.some(f => f.toolId === id));
    setMobilePane('notes');
    setPendingSecondOpinionTools(null);
    setMissedCriticalTools(skippedTools);

    let updated = playerState;
    for (const toolId of skippedTools) {
      updated = flagSkillForRefresher(
        updated,
        toolId,
        `Skipped ${toolId} before finishing this case; one quick rationale check restores full autonomy.`,
      );
    }

    const leading = soapDraft.differentials.find((d) => d.status === 'active');
    const diagnosisMatched = matchesCaseDiagnosis(CASE_FILE.case_id, leading?.condition);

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

    const choseTargetedPlan =
      soapDraft.selectedRxIds.includes('rx_amoxicillin') ||
      soapDraft.selectedRxIds.includes('rx_watchful_safety');
    if (CASE_FILE.case_id==='pcp_001_otitis' && diagnosisMatched && choseTargetedPlan && !soapDraft.selectedRxIds.includes('rx_ear_drops')) {
      updated = recordConceptsBatch(
        updated,
        ['eustachian_drainage', 'beta_lactam_pharmacology'],
        'applied',
      );
    }

    updated = recordCompletedCase(updated, {
      case_id: CASE_FILE.case_id,
      completed_at: new Date().toISOString(),
      practice: immersive ? practiceReview() : undefined,
      decisions: [
        ...(leading ? [(coachedSteps.some(k => ['possibility','rank'].includes(k)) ? 'Guided choice' : 'Your choice') + ' · ' + leading.condition] : []),
        ...CASE_FILE.rx_options.filter(r => soapDraft.selectedRxIds.includes(r.id)).map(r =>
          (coachedSteps.some(k => ['plan','cause','review'].includes(k)) ? 'Guided plan' : 'Your plan') + ' · ' + r.name),
      ],
      planMatched: CASE_FILE.rx_options.some(r=>r.appropriate && soapDraft.selectedRxIds.includes(r.id)) &&
        (!['pcp_001_otitis','pcp_002_strep','pcp_003_asthma','pcp_004_cellulitis','pcp_005_uti','pcp_007_pneumonia'].includes(activeCaseId) ||
          CASE_FILE.rx_options.some(r=>r.appropriate && !['rx_analgesia','rx_elevation','rx_hydration','rx_cxr_followup','rx_prednisolone'].includes(r.id) && soapDraft.selectedRxIds.includes(r.id))) &&
        !CASE_FILE.rx_options.some(r=>!r.appropriate && soapDraft.selectedRxIds.includes(r.id)),
      diagnosis_matched: diagnosisMatched,
      missed_checks: skippedTools,
      minutes_used: minutesUsed,
    });
    setPlayerState(updated);
    setExpandDeepDiveOnOpen(false);
    setDebriefOpen(true);
  };

  const handleExploreConcepts = (
    conceptIds: string[],
    depth: ConceptDepth = 'deep_dive',
  ) => {
    setPlayerState((prev) => recordConceptsBatch(prev, conceptIds, depth));
  };

  const handleChangeScaffoldingOverride = (override: ScaffoldingOverride) => {
    setPlayerState((prev) => setScaffoldingOverride(prev, override));
  };

  const handleOpenScienceLab = (conceptId?: string, topic = 0) => {
    setScienceStart(topic);
    setDrawerState((prev) => ({ ...prev, open: false }));
    setFocusScienceConceptId(conceptId ?? null);
    setActiveCastId('science_noor');
    setMobilePane('room');
    setScienceOpen(immersive);
  };

  const handleDirectorAction = (
    action: CaseDirectorRecommendation['suggestedActionType'],
  ) => {
    setDrawerState((prev) => ({ ...prev, open: false }));
    if (action === 'open_science_lab') {
      setFocusScienceConceptId(null);
      setExpandDeepDiveOnOpen(true);
      setDebriefOpen(true);
      return;
    }
    if (action === 'replay_consolidate') {
      handleRestartCase();
      return;
    }
    // resume_refresher -> focus Dr. Chen or Room 2
    const activeRefresher = Object.entries(playerState.skills).find(([, s]) =>
      Boolean(s.refresher_reason),
    );
    if (activeRefresher) {
      const [toolId] = activeRefresher;
      setEquippedToolId(toolId);
      setActiveLens('focused');
      setMobilePane('room');
    }
  };

  const handleAttemptFinalize = () => {
    const doneIds = new Set(findings.map((f) => f.toolId));
    const missing: string[] = [];
    const nudge = CASE_FILE.second_opinion_nudge;
    const checks = [nudge.trigger_if_missed_tool, nudge.secondary_missed_tool];
    for (const id of checks) if (id && !doneIds.has(id)) missing.push(id);

    if (missing.length > 0) {
      setPendingSecondOpinionTools(missing);
      setActiveCastId('attending_chen');
      setMobilePane('talk');
    } else {
      finalizeAndOpenDebrief([]);
    }
  };

  const handleSelectCase = (nextCaseId: string) => {
    if (adult && nextCaseId === 'practice') {
      setPractice('intro');
      setBriefing(true);
      return;
    }
    setPractice('off');
    const targetCase = CASE_REGISTRY[nextCaseId] ?? CASE_REGISTRY[DEFAULT_CASE_ID];
    auscultationSynth.stop();
    setBriefing(true);
    setExamArea(targetCase.delivery?.exam.area ?? (targetCase.case_id==='pcp_004_cellulitis'?'legs':targetCase.case_id==='pcp_002_strep'?'throat':''));
    setImmersive(false);
    setEarSide('right');
    setActiveCaseId(targetCase.case_id);
    setMinutesUsed(0);
    setMeasuredVitals({});
    setFindings([]);
    setRecordedNoteIds(new Set());
    setSpottedCues([]);
    setRevealedInterpretations(new Set());
    setLoggedFreeBedsideObs(false);
    setDiscoveredIdentity({
      name: false,
      age: false,
      sex_gender: false,
      chief_complaint: false,
    });
    const nextThreads=buildInitialThreads(targetCase, clinicianName);
    const previous=playerState.completed_cases.find(v=>v.case_id===targetCase.case_id);
    if (previous && nextThreads.patient_leo?.length) {
      const greeting=nextThreads.patient_leo[0];
      greeting.text='Hi again. I’m back with similar symptoms. '+greeting.text;
    }
    setThreads(nextThreads);
    setSoapDraft(buildInitialSoap());
    setCoachedSteps([]);
    setActiveCastId('patient_leo');
    setActiveLens('bedside');
    setEquippedToolId(
      targetCase.delivery || targetCase.case_id === 'pcp_002_strep' ? 'inspection_general' : 'otoscope',
    );
    setMobilePane('room');
    setPendingRationaleGate(null);
    setPendingSecondOpinionTools(null);
    setMissedCriticalTools([]);
    setBundlesOpen(false);
    setDebriefOpen(false);
    setExpandDeepDiveOnOpen(false);
    setFocusScienceConceptId(null);
    showMobileToast(
      targetCase.case_id === activeCaseId
        ? 'Mission reset — skills kept ✓'
        : `Loaded ${targetCase.title}`,
    );
  };

  const handleRestartCase = () => handleSelectCase(activeCaseId);

  const handleSaveAndExit = async () => {
    let activeUser = user;
    if (!activeUser) {
      activeUser = await handleSignIn();
      if (!activeUser) return;
    }
    try {
      await savePlayerProgressToFirestore(activeUser.uid, playerState);
      setSaveStatusText('Saved to Cloud ✓');
      showMobileToast('Saved to Cloud ✓');
    } catch {
      setSaveStatusText('Saved locally');
    }
    window.setTimeout(() => setSaveStatusText(null), 1800);
  };

  const handleSimulateDecay = (skillId: string) => {
    setPlayerState((prev) =>
      flagSkillForRefresher(
        prev,
        skillId,
        `Refresher queued on ${skillId}: explain why this check matters once to restore autonomy.`,
      ),
    );
    appendToThread('attending_chen', {
      sender: 'contact',
      authorName: 'Dr. Chen',
      speakerPortrait: 'attending_chen',
      text: `Quick heads-up: I placed an amber refresher dot on ${skillId}. Next time you record that check, I'll ask one quick "why" question.`,
      variant: 'refresher',
    });
  };

  const activeRefresherCount = Object.values(playerState.skills).filter((s) =>
    Boolean(s.refresher_reason),
  ).length;
  const completedIds = new Set(findings.map((f) => f.toolId));

  const visibleHotbarIds =
    uiStage === 1
      ? ['stethoscope', 'vitals_bp', 'otoscope', 'vitals_temp', 'inspection_general']
      : playerState.pinned_quick_tools.slice(0, 6);
  const slotIdx = visibleHotbarIds.indexOf(equippedToolId);
  const equippedSlotNumber = slotIdx >= 0 ? slotIdx + 1 : null;

  const hasAttendingAlert = Boolean(pendingRationaleGate || pendingSecondOpinionTools);
  const mobileNotesCount =
    soapDraft.subjectivePinned.length +
    findings.length +
    soapDraft.differentials.length;

  if (practice === 'room') {
    return (
      <Suspense fallback={<p>Preparing Evelyn’s room…</p>}>
        <Clinic adult caseFile={CASE_REGISTRY.pcp_008_knee} practice={(complete) => {
          if (complete) localStorage.setItem('rounds.firstVisit', 'complete');
          setPractice(complete || immersive ? 'off' : 'intro');
          setBriefing(!immersive);
        }}
          leave={() => { setPractice('off'); setBriefing(true); }}
          panel="" speaker="" minutes={0} findings={[]}
          act={() => {}} inspect={() => {}} record={() => {}} />
      </Suspense>
    );
  }

  return (
    <ScienceSession.Provider value={scienceSession(activeCaseId, user?.uid)}>
    <GlossaryMasteryContext.Provider value={masteryContextValue}>
    <div className="rounds-frame" data-side-exam={canSplitExam && sideExam || undefined} data-clinic={immersive ? workspace || 'scene' : undefined}>
      {immersive && <Suspense fallback={<button className="btn" onClick={() => setImmersive(false)}>Loading room · Return to 2D</button>}>
        <Clinic coaching={{
          draft: soapDraft,
          asked: askedPatient,
          markCoached, guided: coachedSteps, practiced: independentSkills(playerState), familiar: familiarWords(playerState),
          learned: learnConcept,
          paused: !!(pendingRationaleGate || pendingSecondOpinionTools || debriefOpen || catalogOpen || destination !== null || briefing),
        }} sideExam={canSplitExam && sideExam} inspect={inspectArea} key={activeCaseId} caseFile={CASE_FILE} adult={adult} record={(id,summary)=>{
            if (care?.effect==='inhaler' && (id==='care:early'||id==='care:restOnly')) {
              const line=id==='care:early'?'Breathing a little easier. Still wheezing.':'Rest alone has not relieved the breathing difficulty.';
              setFindings(prev=>prev.some(f=>f.toolId===id)?prev:[{toolId:id,label:id==='care:early'?'Early response':'Rest alone',summary:line,detail:line,status:'info',measuredAtMin:minutesUsed},...prev]);
              return;
            }
            if (care && (id === care.given || id === care.checked)) {
              const given = id === care.given;
              const label = given ? care.label+' · Provided' : care.label+' · After '+care.minutes+' min';
              const line = given ? care.during : care.response + (care.pain === undefined ? '' : ' Pain now '+care.pain+'/10.');
              setFindings(prev => prev.some(f=>f.toolId===id) || (!given && !prev.some(f=>f.toolId===care.given))
                ? prev : [{toolId:id,label,summary:line,detail:line,status:'info',measuredAtMin:minutesUsed},...prev]);
              const rx = care.rx;
              if (given && rx) setSoapDraft(prev=>({...prev,planCategory:prev.planCategory || 'medication',
                selectedRxIds:Array.from(new Set([...prev.selectedRxIds,rx]))}));
              return;
            }
            if (care?.effect === 'inhaler' && CASE_FILE !== baseline && ['oxygen','vitals_bp','stethoscope','inspection_general'].includes(id)) {
              const gate = CASE_FILE.tool_mastery_gates.find(g=>g.tool_id===id);
              const line = summary || gate?.finding_summary;
              if (!line) return;
              const keys = id==='oxygen' ? ['spo2','hr'] : gate?.vital_keys || [];
              if (keys.length) setMeasuredVitals(prev=>({...prev,...Object.fromEntries(keys.map(k=>[k,CASE_FILE.patient.vitals[k]]))}));
              const label = 'Recheck ('+CASE_FILE.patient.vitals.rr+') · '+({oxygen:'Pulse oximetry',vitals_bp:'Vitals',stethoscope:'Chest'}[id] || 'Appearance');
              setFindings(prev=>prev.some(f=>f.toolId===id && f.label===label) ? prev :
                [{toolId:id,label,summary:line,detail:line,status:'info',measuredAtMin:minutesUsed},
                ...prev.map(f=>f.toolId===id ? {...f,toolId:'before:'+f.label+':'+id,label:'Before · '+f.label} : f)]);
              return;
            }
            if(id.startsWith('palpation:')){
              const site=CASE_FILE.sensory_media.abdominal_exam?.palpation?.[id.slice(10)];
              if(!site || findings.some(f=>f.toolId===id)) return;
              setFindings(prev=>prev.some(f=>f.toolId===id)?prev:[{toolId:id,label:site.label,summary:site.finding,detail:site.finding,status:site.discomfort?'abnormal':'normal',measuredAtMin:minutesUsed},...prev]);
              const complete=['lower','leftFlank','rightFlank'].every(key=>
                'palpation:'+key===id || findings.some(f=>f.toolId==='palpation:'+key));
              if(!complete)return;
              id='inspection_general';
            }
            if(id==='oxygen' && summary){
              setFindings(prev=>prev.some(f=>f.toolId===id)?prev:[{toolId:id,label:'Pulse oximetry',summary,detail:summary,status:'info',measuredAtMin:minutesUsed},...prev]);
              return;
            }
            const gate=CASE_FILE.tool_mastery_gates.find(g=>g.tool_id===id);
            if(gate && !findings.some(f=>f.toolId===id)) {
              handlePerformAndRecordTool(summary ? {...gate, finding_summary:summary, finding_detail:summary, status:'info',patient_specific_rationale:''} : gate);
            }
          }} reply={threads.patient_leo?.filter(m => m.sender === 'contact').at(-1)} findings={findings} minutes={minutesUsed} panel={workspace} speaker={activeCastId}
          leave={reason => { setImmersive(false); if (reason) showMobileToast(reason); }}
          act={(action, side) => {
            if (side) setEarSide(side);
            if (action === 'close') {
              if (sideExam) setSideExam(false);
              else { setDesk(null); setDrawer(false); }
              return;
            }
            if (action === 'science' || action === 'lungScience') { handleOpenScienceLab(undefined, action === 'lungScience' ? 2 : 0); return; }
            if (action === 'rooms') { setDestination(''); return; }
            if (action === 'finish') {
              if (soapDraft.differentials.some(d => d.status === 'active') && soapDraft.planCategory) {
                handleAttemptFinalize();
              } else {
                setMobilePane('notes');
                requestAnimationFrame(() => {
                  const target = soapDraft.differentials.some(d => d.status === 'active') ? 'plan' : 'possibilities';
                  document.getElementById('notes-' + target + '-title')?.scrollIntoView({block:'start'});
                });
              }
              return;
            }
            if (action === 'journal' || action === 'catalog' || action === 'tablet' || action === 'timeline' || action === 'anatomy') {
              setSideExam(false);
              setDesk(action);
              return;
            }
            const cast = { maya: 'patient_leo', raj: 'mom_elena', chen: 'attending_chen', noor: 'science_noor' } as const;
            if (action in cast) {
              handleSelectCast(cast[action as keyof typeof cast]);
              setMobilePane('talk');
              return;
            }
            if (action === 'notes' || action === 'checks' || action === 'possibilities' || action === 'plan') {
              setMobilePane('notes');
              requestAnimationFrame(() => {
                const section = action === 'notes' ? 'story' : action;
                document.getElementById('notes-' + section + '-title')?.closest('section')?.scrollIntoView({block:'start'});
              });
              return;
            }
            if (action === 'room') { setActiveLens('bedside'); setMobilePane('room'); return; }
            const item = UNIFIED_CATALOG.find(i => i.id === action);
            if (item) {
              handleEquipOrRunItem(item);
              if (desk === 'tablet' && (action === 'rapid_strep' || action === 'urine_dipstick')) {
                setMobilePane('room');
              }
            }
            else inspectArea(action);
          }} />
      </Suspense>}

      <a href="#ehr-main" className="skip-link visually-hidden">
        Skip to active examination view
      </a>

      {/* ZONE 1: Slim Context Top Strip */}
      <TopLedgerStrip
        enterRoom={(adult || activeCaseId === "pcp_002_strep") && !immersive ? enterClinic : undefined}
        caseFile={CASE_FILE}
        uiStage={uiStage}
        patientIdentity={patientIdentity}
        minutesUsed={minutesUsed}
        activeRefresherCount={activeRefresherCount}
        saveStatusText={saveStatusText}
        user={user}
        aiConfig={aiConfig}
        onSignIn={() => {
          void handleSignIn();
        }}
        onSignOut={() => {
          void handleSignOut();
        }}
        onOpenAiSettings={() => setAiModalOpen(true)}
        onOpenSkillTree={() => setDrawerState({ open: true, tab: 'skills' })}
        onOpenWalkthrough={() => setWalkthroughOpen(true)}
        onSelectCase={id => id === 'followup' ? setFollowUp(true) : handleSelectCase(id)}
        onSaveAndReset={() => {
          void handleSaveAndExit();
        }}
      />

      {/* NON-MODAL 3-PANEL WORKSPACE (3 Columns on Desktop · Active Pane on Mobile) */}
      <div className="three-panel-grid"  data-mobile-pane={mobilePane}>
        <div className="pane-slot pane-slot--talk">
          <CommunicationsTeamPanel
            caseFile={CASE_FILE}
            uiStage={uiStage}
            playerState={playerState}
            scaffolding={scaffolding}
            activeCastId={activeCastId}
            onSelectCast={handleSelectCast}
            threads={threads}
            loggedStoryClues={soapDraft.subjectivePinned}
            isPaging={isPaging}
            activeJobs={activeJobs}
            pendingRationaleGate={pendingRationaleGate}
            rationaleError={rationaleError}
            pendingSecondOpinionTools={pendingSecondOpinionTools}
            onSubmitRationale={handleSubmitRationale}
            onCancelRationale={() => {
              setPendingRationaleGate(null);
              setRationaleError(null);
            }}
            onSecondOpinionAction={(action) => {
              if (action === 'back') {
                setPendingSecondOpinionTools(null);
                const firstMissing = pendingSecondOpinionTools?.[0] ?? 'otoscope';
                if (firstMissing === 'inspection_general') {
                  const areas: Record<string,string> = {pcp_002_strep:'throat',pcp_004_cellulitis:'legs',pcp_006_conjunctivitis:'eyes'};
                  setExamArea(CASE_FILE.delivery?.exam.area ?? areas[activeCaseId] ?? '');
                }
                setEquippedToolId(firstMissing);
                setActiveLens('focused');
                setMobilePane('room');
              } else {
                finalizeAndOpenDebrief(pendingSecondOpinionTools ?? []);
              }
            }}
            onSendMessage={handleSendCastMessage}
            onLogClue={handleLogStoryClue}
            onRunDelegation={handleRunDelegation}
            onSelectTerm={handleSelectGlossaryTerm}
            onShowScience={immersive ? (topic) => handleOpenScienceLab(undefined, topic) : undefined}
            focusScienceConceptId={focusScienceConceptId}
            onExploreConcepts={handleExploreConcepts}
            triageVitalsLogged={findings.some((f) => f.label === 'Intake Triage Vitals (RN Handoff)')}
            onLogTriageVitals={() => {
              const note =
                CASE_FILE.contacts.find((c) => c.availability === 'notes_only')?.static_note ?? '';
              const v = CASE_FILE.patient.vitals;
              const hasTemp = /\b(temp|°c|°f|afebrile|fever)\b/i.test(note);
              const hasBp = /\bbp\b|\b\d{2,3}\/\d{2,3}\b/i.test(note);
              const hasHr = /\b(hr|bpm|pulse)\b/i.test(note);
              const hasRr = /\brr\b/i.test(note);
              const hasSpo2 = /\bspo2\b/i.test(note);
              const hasWeight = /\b(weight|kg)\b/i.test(note);
              const parts: string[] = [];
              setMeasuredVitals((prev) => {
                const next = { ...prev };
                if (hasTemp && v.temp) { next.Temp = v.temp; next.temp = v.temp; parts.push(`Temp ${v.temp}`); }
                if (hasBp && v.bp) { next.BP = v.bp; next.bp = v.bp; parts.push(`BP ${v.bp}`); }
                if (hasHr && v.hr) { next.HR = v.hr; parts.push(`HR ${v.hr}`); }
                if (hasRr && v.rr) { next.RR = v.rr; parts.push(`RR ${v.rr}`); }
                if (hasSpo2 && v.spo2) { next.SpO2 = v.spo2; parts.push(`SpO₂ ${v.spo2}`); }
                if (hasWeight && v.weight) { next.Weight = v.weight; parts.push(`Weight ${v.weight}`); }
                return next;
              });
              const summaryParts: string[] = [];
              if (hasTemp && v.temp) summaryParts.push(`Temp ${v.temp}`);
              if (hasBp && v.bp) summaryParts.push(`BP ${v.bp}`);
              if (hasHr && v.hr) summaryParts.push(`HR ${v.hr}`);
              if (hasRr && v.rr) summaryParts.push(`RR ${v.rr}`);
              if (hasSpo2 && v.spo2) summaryParts.push(`SpO₂ ${v.spo2}`);
              if (hasWeight && v.weight) summaryParts.push(`Weight ${v.weight}`);
              if (summaryParts.length === 0) return;
              setFindings((prev) => {
                if (prev.some((f) => f.label === 'Intake Triage Vitals (RN Handoff)')) return prev;
                return [
                  ...prev,
                  {
                    toolId: 'vitals_bp',
                    category: 'vitals',
                    label: 'Intake Triage Vitals (RN Handoff)',
                    summary: summaryParts.join(' · '),
                    detail: `Imported from RN triage handoff note: ${summaryParts.join(', ')}.`,
                    status: 'info',
                    measuredAtMin: minutesUsed,
                  },
                ];
              });
            }}
          />
        </div>

        {activeCastId === 'science_noor' && (!immersive || (drawer && scienceOpen)) ? (
          <div className="pane-slot pane-slot--science-workspace">
            <section
              className="journal-panel"
              aria-label="Science Deep-Dive — Visual Models and Labs"
            >
              <div className="panel-ornate-header">
                <LeafSprig className="leaf-sprig--left" />
                <h2 className="panel-ornate-title">
                  Science with Dr. Noor
                </h2>
                <LeafSprig flip className="leaf-sprig--right" />
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  padding: '0.55rem 0.9rem',
                  borderBlockEnd: '1px solid var(--paper-rule)',
                  background: 'var(--paper)',
                  flexShrink: 0,
                }}
              >
                <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {immersive ? 'Explore at your own pace. No time cost.' : 'Explore diagrams while talking with Dr. Noor. No time cost.'}
                </span>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => {
                    if (immersive) {
                      setMobilePane('talk');
                    } else {
                      setActiveCastId('patient_leo');
                      setMobilePane('room');
                    }
                  }}
                >
                  <ArrowLeft size={13} aria-hidden="true" />
                  <span>{immersive ? 'Chat with Dr. Noor' : 'Return to Patient Room'}</span>
                </button>
              </div>

              <div className="science-workspace-scroll">
                {illustrations[activeCaseId] && (
                  <ScienceMap key={activeCaseId} file={CASE_FILE} initial={scienceStart} />
                )}
                {(() => {
                  const plateSrc = resolveCaseMediaUrl(
                    CASE_FILE.svg_debrief.illustration_image,
                  );
                  return (
                    <details open={!illustrations[activeCaseId]}>
                      <summary className="deep-dive-summary">Compare findings</summary>
                      <div className="debrief-visual-header">
                        <div>
                          <p className="section-kicker" style={{ margin: 0 }}>
                            How it works
                          </p>
                          <h3 className="section-heading" style={{ margin: '0.1rem 0 0' }}>
                            {CASE_FILE.svg_debrief.title}
                          </h3>
                        </div>

                        {plateSrc && (
                          <div
                            className="deep-dive-toggle-group"
                            role="group"
                            aria-label="Anatomy visual format"
                          >
                            <button
                              type="button"
                              className={`btn btn--sm ${scienceDiagramMode === 'plate' ? 'btn--primary' : ''}`}
                              aria-pressed={scienceDiagramMode === 'plate'}
                              onClick={() => setScienceDiagramMode('plate')}
                            >
                              Anatomical Plate
                            </button>
                            <button
                              type="button"
                              className={`btn btn--sm ${scienceDiagramMode === 'schematic' ? 'btn--primary' : ''}`}
                              aria-pressed={scienceDiagramMode === 'schematic'}
                              onClick={() => setScienceDiagramMode('schematic')}
                            >
                              Flow Schematic
                            </button>
                          </div>
                        )}
                      </div>

                      {plateSrc && scienceDiagramMode === 'plate' ? (
                        <figure className="debrief-plate-figure">
                          <button
                            type="button"
                            className="debrief-plate-zoom-btn"
                            onClick={() =>
                              setLightboxImage({
                                src: plateSrc,
                                alt:
                                  CASE_FILE.svg_debrief.illustration_alt ??
                                  CASE_FILE.svg_debrief.title,
                                title: CASE_FILE.svg_debrief.title,
                                caption: CASE_FILE.svg_debrief.caption,
                              })
                            }
                            aria-label={`Inspect ${CASE_FILE.svg_debrief.title} anatomical plate full screen`}
                          >
                            <img
                              src={plateSrc}
                              alt={
                                CASE_FILE.svg_debrief.illustration_alt ??
                                CASE_FILE.svg_debrief.title
                              }
                              className="debrief-plate-img"
                            />
                            <span className="debrief-plate-zoom-pill">
                              <Maximize2 size={12} aria-hidden="true" />
                              <span>Click to Zoom Plate</span>
                            </span>
                          </button>
                          <figcaption className="debrief-plate-caption">
                            {CASE_FILE.svg_debrief.caption}
                          </figcaption>
                        </figure>
                      ) : (
                        <DebriefSvgSchematic debrief={CASE_FILE.svg_debrief} />
                      )}
                    </details>
                  );
                })()}

                {scienceLesson ? (
                  <div className="science-explanations">
                    {scienceLesson.prompts.map((topic) => (
                      <details key={topic.id}>
                        <summary>{topic.question}</summary>
                        <p>{topic.explanation}</p>
                      </details>
                    ))}
                  </div>
                ) : <DebriefDeepDive
                  caseFile={CASE_FILE}
                  playerState={playerState}
                  scaffolding={scaffolding}
                  defaultOpen
                  focusConceptId={focusScienceConceptId}
                  hideTutor
                  onExploreConcepts={handleExploreConcepts}
                  onSelectTerm={handleSelectGlossaryTerm}
                />}
              </div>
            </section>
          </div>
        ) : null}
        {(immersive || activeCastId !== 'science_noor') && (
          <>
            <div className="pane-slot pane-slot--room">
              <ActiveViewPanel immersive={immersive}
                earSide={earSide}
                setEarSide={setEarSide}
                caseFile={CASE_FILE}
                uiStage={uiStage}
                playerState={playerState}
                activeLens={activeLens}
                activeCastId={activeCastId}
                onSelectRoomPerson={(personId) => {
                  setActiveCastId(personId);
                  setMobilePane('talk');
                }}
                key={activeCaseId + String(briefing)}
                examArea={examArea}
                onOpenInspection={inspectArea}
                onChangeLens={setActiveLens}
                equippedToolId={equippedToolId}
                equippedSlotNumber={equippedSlotNumber}
                measuredVitals={measuredVitals}
                findings={findings}
                recordedNoteIds={recordedNoteIds}
                spottedCues={spottedCues}
                revealedInterpretations={revealedInterpretations}
                onToggleCue={handleToggleCue}
                onRecordBedsideCues={handleRecordBedsideCues}
                onLogFreeBedsideObservation={handleLogFreeBedsideObservation}
                onPerformAndRecordTool={handlePerformAndRecordTool}
                onRequestInterpretation={handleRequestInterpretation}
                onRecordLabToNotes={(f) => {
                  setRecordedNoteIds((prev) => new Set(prev).add(f.toolId));
                  handleLogStoryClue(`${f.label}: ${f.summary}`);
                }}
                onRunWildGoose={handleRunWildGoose}
                onOpenCatalog={() => { if (immersive) { setSideExam(false); setDesk('catalog'); } else setCatalogOpen(true); }}
                onOpenLightbox={setLightboxImage}
                onSelectTerm={handleSelectGlossaryTerm}
              />
            </div>

            <div className="pane-slot pane-slot--notes">
              <LivingCaseNotesPanel
                caseFile={CASE_FILE}
                patientIdentity={patientIdentity}
                scaffolding={scaffolding}
                measuredVitals={measuredVitals}
                findings={findings}
                soapDraft={soapDraft}
                onChangeSoap={setSoapDraft}
                onAttemptFinalize={handleAttemptFinalize}
                onSelectTerm={handleSelectGlossaryTerm}
              />
            </div>
          </>
        )}
      </div>

      {/* Quiet Non-Blocking Mobile Confirmation Toast */}
      {mobileToast && (
        <div className="mobile-toast" role="status" aria-live="polite">
          {mobileToast}
        </div>
      )}

      {/* ZONE 5: Bottom Thumb Dock (Wooden Tool Bar + Mobile 3-Tab Switcher) */}
      <div className="bottom-dock-stack">
        <HybridBottomDock available={CASE_FILE.delivery?CASE_FILE.catalog_available:undefined}
          uiStage={uiStage}
          playerState={playerState}
          glossaryTerms={CASE_FILE.glossary_terms}
          equippedToolId={equippedToolId}
          findings={findings}
          selectedRxIds={soapDraft.selectedRxIds}
          starterTray={CASE_FILE.suggested_starter_tray}
          bundlesOpen={bundlesOpen}
          onEquipOrRunItem={handleEquipOrRunItem}
          onOpenCatalog={() => { if (immersive) { setSideExam(false); setDesk('catalog'); } else setCatalogOpen(true); }}
          onToggleBundles={() => setBundlesOpen((prev) => !prev)}
          onRunBundle={handleRunBundle}
          onCreateCustomBundle={(setDef: OrderSetDefinition) =>
            setPlayerState((prev) => addCustomOrderSet(prev, setDef))
          }
          onSelectTerm={handleSelectGlossaryTerm}
        />

        <MobileNavBar
          activePane={mobilePane}
          onSelectPane={setMobilePane}
          hasAttendingAlert={hasAttendingAlert}
          notesCount={mobileNotesCount}
        />
      </div>

      {/* Full-Screen Click-to-Inspect Image Lightbox */}
      <ImageLightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />

      {workspace === 'journal' && <Journal id={activeCaseId} player={playerState}
        back={() => { setSideExam(false); setDesk('tablet'); }}
        toggle={word => {
          const words = new Set(playerState.familiarWords ?? []);
          const review = new Set(playerState.reviewWords ?? []);
          if (familiarWords(playerState).has(word)) { words.delete(word); review.add(word); }
          else { words.add(word); review.delete(word); }
          saveLearning({ familiarWords: [...words], reviewWords: [...review] });
        }} />}

      {/* Searchable All Tests & Labs / Hotbar Customization Dialog */}
      <CatalogChestModal available={CASE_FILE.delivery?CASE_FILE.catalog_available:undefined}
        open={immersive ? desk === 'catalog' : catalogOpen}
        onTablet={immersive ? () => { setSideExam(false); setDesk('tablet'); } : undefined}
        playerState={playerState}
        glossaryTerms={CASE_FILE.glossary_terms}
        completedIds={completedIds}
        selectedRxIds={soapDraft.selectedRxIds}
        onClose={() => { setSideExam(false); setDesk(null); setCatalogOpen(false); }}
        onTogglePin={(itemId) =>
          setPlayerState((prev) => togglePinnedQuickTool(prev, itemId))
        }
        onActivateItem={handleEquipOrRunItem}
        onSelectTerm={handleSelectGlossaryTerm}
      />

      {/* Annotated Anatomical Plate + Optional Science Labs & Socratic Science Tutor Modal */}
      <DebriefModal onLearn={learnConcept}
        lessonReview={debriefOpen && immersive ? practiceReview() : []}
        open={debriefOpen}
        caseFile={CASE_FILE}
        playerState={playerState}
        scaffolding={scaffolding}
        findings={findings}
        soapDraft={soapDraft}
        minutesUsed={minutesUsed}
        missedCriticalTools={missedCriticalTools}
        initialExpandDeepDive={expandDeepDiveOnOpen}
        focusScienceConceptId={focusScienceConceptId}
        onClose={() => {
          setDebriefOpen(false);
          setExpandDeepDiveOnOpen(false);
          setFocusScienceConceptId(null);
        }}
        onRestartCase={handleRestartCase}
        onSelectCase={handleSelectCase}
        onExploreConcepts={handleExploreConcepts}
        onOpenLightbox={setLightboxImage}
        onSelectTerm={handleSelectGlossaryTerm}
      />

      {/* Rounds Map (Canopy & Roots) / Case Director / Guidance Level Modal */}
      <SkillTreeGlossaryModal
        open={drawerState.open}
        initialTab={drawerState.tab}
        playerState={playerState}
        glossaryTerms={CASE_FILE.glossary_terms}
        activeCaseId={activeCaseId}
        onSelectCase={handleSelectCase}
        onClose={() => setDrawerState((prev) => ({ ...prev, open: false }))}
        onChangeScaffoldingOverride={handleChangeScaffoldingOverride}
        onDirectorAction={handleDirectorAction}
        onOpenScienceLab={handleOpenScienceLab}
        onSimulateDecay={handleSimulateDecay}
        onResetState={() => {
          setPlayerState(resetPlayerState());
          setActiveGlossaryTerm(null);
        }}
        onSelectTerm={handleSelectGlossaryTerm}
      />

      {/* BYOK Conversation AI Admin Settings (Gemini / OpenAI / Offline) */}
      <AdminAiSettingsModal
        open={aiModalOpen}
        user={user}
        aiConfig={aiConfig}
        saving={aiSaving}
        authError={authError}
        needsStandaloneBrowser={needsStandaloneBrowser}
        onClose={() => setAiModalOpen(false)}
        onSignIn={() => {
          void handleSignIn();
        }}
        onSaveConfig={handleSaveAiConfig}
      />

      {/* First-Time & Returning User Interactive Spotlight Walkthrough */}
      {destination !== null && (
        <Briefing open title="Switch rooms" onClose={() => setDestination(null)}
          footer={<div className="exam-actions">
            <button className="btn" onClick={() => setDestination(null)}>Stay in this room</button>
            <button className="btn btn--primary" disabled={!destination} onClick={() => {
              setDestination(null);
              handleSelectCase(destination);
            }}>Switch and open briefing</button>
          </div>}>
          <p>Switching rooms clears your current visit. To get feedback first, stay in this room and choose Finish visit.</p>
          <select className="stage-select" aria-label="Choose another room" style={{width:'100%'}}
            value={destination} onChange={event => setDestination(event.target.value)}>
            <option value="" disabled>Choose another room</option>
            {PLAYABLE_CASE_IDS.filter(id => id !== activeCaseId).map(id => {
              const file = CASE_REGISTRY[id];
              const room = (file.title + ' ' + file.subtitle).match(/Room \d+/i)?.[0];
              return <option key={id} value={id}>{room ?? 'Exam room'} · {(CASE_SHORT_LABELS[id] ?? file.title).replace(/^Case #\d+ · /, '')}</option>;
            })}
          </select>
        </Briefing>
      )}
      {followUp && <FollowUp close={() => setFollowUp(false)} />}
      {!followUp && <Briefing open={briefing} title={intro ? 'A small scrape' : CASE_FILE.title}
        subtitle={intro ? 'First visit · Guided practice' : CASE_FILE.specialty + ' · Case briefing'}
        onClose={() => { setPractice('off'); setBriefing(false); }} lightDismiss={false}
        footer={<div className="exam-actions">
          <select
            aria-label="Switch clinical case"
            className="stage-select"
            value={intro ? 'practice' : activeCaseId}
            onChange={(e) => handleSelectCase(e.target.value)}
          >
            {adult && <option value="practice">First visit · A small scrape</option>}
            {PLAYABLE_CASE_IDS.map((id) => (
              <option key={id} value={id}>
                {CASE_SHORT_LABELS[id] ?? id}
              </option>
            ))}
          </select>
          {intro ? (
            <button className="btn btn--primary" onClick={() => {
              setWalkthroughOpen(false);
              setBriefing(false);
              setPractice('room');
            }}>Start guided visit</button>
          ) : <>
          {activeCaseId === 'pcp_002_strep' && (
            <button className="btn" onClick={() => setFollowUp(true)}>Family follow-up with Maya</button>
          )}
          {(adult || activeCaseId === 'pcp_002_strep') &&
            <button className="btn btn--primary" onClick={enterClinic}>Enter 3D room</button>}
          <button className="btn btn--primary" onClick={() => setBriefing(false)}>Start visit</button>
          </>}
        </div>}>
        <Career player={playerState} start={handleSelectCase} id={intro?undefined:activeCaseId}/>
        {intro ? <>
          <p>Evelyn, 66, scraped her knee on a bench. Her daughter Jo is worried.</p>
          <p>Talk to them, look at the scrape, and help Evelyn put on a bandage.</p>
          <p>Take your time. There’s no timer, quiz, or score.</p>
        </> : <>

        {CASE_FILE.sensory_media.patient_visual && <img className="briefing-photo" src={resolveCaseMediaUrl(CASE_FILE.sensory_media.patient_visual)}
          alt={CASE_FILE.sensory_media.patient_visual_alt} />}
        <h3>{CASE_FILE.patient.name}, {CASE_FILE.patient.age}</h3>
        <p>{CASE_FILE.patient.chief_complaint}</p>
        <h3>What to practice</h3>
        <ol>
          {(CASE_PRACTICE_STEPS[activeCaseId] ?? [
            'Gather a focused history of how the symptoms began.',
            'Perform targeted physical exams and review vital signs.',
            'Formulate a differential diagnosis and explain your treatment plan.',
          ]).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        </>}
      </Briefing>}
      <WalkthroughModal
        open={walkthroughOpen && !briefing && !followUp}
        onFocusMobilePane={setMobilePane}
        onClose={() => setWalkthroughOpen(false)}
      />

      {/* Top-Layer 3-Depth Medical Hint Card (renders above both workspace AND open modals) */}
      <GlossaryTooltipPopover
        term={activeGlossaryTerm}
        isLoading={termLoading}
        termMastery={
          activeGlossaryTerm
            ? playerState.term_mastery?.[activeGlossaryTerm.term.toLowerCase()]
            : undefined
        }
        onOpenScienceLab={(conceptId) => handleOpenScienceLab(conceptId)}
        onDismiss={() => {
          termLookupReqIdRef.current += 1;
          setTermLoading(false);
          setActiveGlossaryTerm(null);
        }}
      />

      {/* Floating Highlight-Anything Lookup Pill */}
      <SelectionExplainPill
        onExplainSelection={(selectedText, contextSnippet) => {
          void handleExplainSelection(selectedText, contextSnippet);
        }}
      />
    </div>
    </GlossaryMasteryContext.Provider>
    </ScienceSession.Provider>
  );
}

void CASE_CAST;

export default App;
