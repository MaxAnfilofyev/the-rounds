import { isTeachingVisit } from '../lib/playerState';
import { ExamView } from './ExamView';
import { findArea, examInfo } from '../lib/examViews';
import { mayaViews } from '../lib/mayaViews';
import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  FlaskConical,
  HelpCircle,
  Maximize2,
  Search,
  Stethoscope,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  CaseFile,
  ChartFinding,
  GlossaryTerm,
  PlayerState,
  ToolMasteryGate,
} from '../types/rounds';
import { UNIFIED_CATALOG } from '../data/catalogItems';
import { auscultationSynth, lungPreset } from '../lib/auscultationAudio';
import { resolveCaseMediaUrl } from '../lib/mediaRegistry';
import { CharacterPortrait, LeafSprig } from './BotanicalVisuals';
import { DictationMicButton } from './DictationMicButton';
import { GlossaryText } from './GlossaryText';
import type { LightboxImagePayload } from './ImageLightbox';
import type { UiStageTier } from './TopLedgerStrip';

export type ActiveLensId = 'bedside' | 'focused' | 'labs';

interface ActiveViewPanelProps {
  immersive: boolean;
  earSide: 'left' | 'right';
  setEarSide: (side: 'left' | 'right') => void;
  caseFile: CaseFile;
  uiStage: UiStageTier;
  playerState: PlayerState;
  activeLens: ActiveLensId;
  activeCastId?: string;
  onSelectRoomPerson?: (castId: 'patient_leo' | 'mom_elena') => void;
  examArea: string;
  onOpenInspection: (area: string) => void;
  onChangeLens: (lens: ActiveLensId) => void;
  equippedToolId: string;
  equippedSlotNumber: number | null;
  measuredVitals: Record<string, string>;
  findings: ChartFinding[];
  recordedNoteIds: Set<string>;
  spottedCues: string[];
  revealedInterpretations: Set<string>;
  onToggleCue: (cueId: string) => void;
  onRecordBedsideCues: () => void;
  onLogFreeBedsideObservation: (observationText: string) => void;
  onPerformAndRecordTool: (gate: ToolMasteryGate) => void;
  onRequestInterpretation: (
    toolId: string,
    revealKey: string,
    topicLabel: string,
    interpretationText: string,
  ) => void;
  onRecordLabToNotes: (finding: ChartFinding) => void;
  onRunWildGoose: (label: string, finding: string, minutes: number) => void;
  onOpenCatalog: () => void;
  onOpenLightbox: (payload: LightboxImagePayload) => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

const PLAIN_TOOL_TITLES: Record<string, { title: string; subtitle: string }> = {
  otoscope: { title: 'Ear Exam (Ear Scope)', subtitle: 'Click image to inspect full screen' },
  stethoscope: { title: 'Listen with Stethoscope', subtitle: 'Lungs & Heart Sound Comparison' },
  vitals_temp: { title: 'Oral Thermometer', subtitle: 'Basic Check · Body Temperature' },
  vitals_bp: { title: 'Vital Signs & Scale Weight', subtitle: 'Blood Pressure, Pulse, Breathing & Weight' },
  inspection_general: { title: 'Physical Exam', subtitle: 'Choose any body area to inspect' },
};

export const ActiveViewPanel: React.FC<ActiveViewPanelProps> = ({
  caseFile,
  uiStage,
  playerState,
  immersive,
  activeLens,
  earSide,
  setEarSide,
  activeCastId,
  onSelectRoomPerson,
  examArea, onOpenInspection,
  onChangeLens,
  equippedToolId,
  equippedSlotNumber,
  measuredVitals,
  findings,
  recordedNoteIds,
  spottedCues,
  revealedInterpretations,
  onToggleCue,
  onRecordBedsideCues,
  onLogFreeBedsideObservation,
  onPerformAndRecordTool,
  onRequestInterpretation,
  onRecordLabToNotes,
  onRunWildGoose,
  onOpenCatalog,
  onOpenLightbox,
  onSelectTerm,
}) => {
  const [extraCheckOpen, setExtraCheckOpen] = useState(false);
  const [activeAudio, setActiveAudio] = useState<string | null>(null);
  const [wildGooseInput, setWildGooseInput] = useState('');
  const [bedsideObsInput, setBedsideObsInput] = useState('');

  const equippedGate =
    caseFile.tool_mastery_gates.find((g) => g.tool_id === equippedToolId) ??
    caseFile.tool_mastery_gates.find((g) => g.tool_id === 'otoscope') ??
    caseFile.tool_mastery_gates[0];

  const toolDone = findings.some((f) => f.toolId === equippedGate.tool_id);
  const toolSkill = playerState.skills[equippedGate.tool_id];
  const needsRationale =
    !immersive && !isTeachingVisit(caseFile.case_id) && !toolDone &&
    ((toolSkill?.effective_level ?? 1) === 2 || Boolean(toolSkill?.refresher_reason));

  const labImagingIds = new Set(
    UNIFIED_CATALOG.filter((i) => i.category === 'labs' || i.category === 'imaging').map(
      (i) => i.id,
    ),
  );
  const labFindings = findings.filter((f) => labImagingIds.has(f.toolId));

  const handleToggleAudio = (preset: string) => {
    const playing = auscultationSynth.play(preset, () => setActiveAudio(null));
    setActiveAudio(playing ? preset : null);
  };

  const isMaya = caseFile.case_id === 'pcp_002_strep';
  const inspectingMaya = isMaya && equippedGate.tool_id === 'inspection_general';
  const requestedView = findArea(wildGooseInput);
  const [palpated, setPalpated] = useState(false);
  const [seen, setSeen] = useState(false);
  const inspecting = equippedGate.tool_id === 'inspection_general' && (caseFile.case_id !== 'pcp_005_uti' || !!examArea);
  const rosa = caseFile.case_id === 'pcp_004_cellulitis';
  const extra = inspecting && (caseFile.case_id === 'pcp_005_uti' || (caseFile.delivery ? examArea!==caseFile.delivery.exam.area : rosa ? examArea !== 'legs' : caseFile.case_id === 'pcp_006_conjunctivitis' ? examArea !== 'eyes' : !['throat', 'neck'].includes(examArea)));
  React.useEffect(() => {
    if (inspectingMaya && activeLens === 'focused' && examArea === 'throat') setSeen(true);
  }, [activeLens, inspectingMaya, examArea]);
  const openView = (area: string) => {
    onOpenInspection(area);
    setExtraCheckOpen(false);
    setWildGooseInput('');
  };
  const incomplete = inspectingMaya && !toolDone && (!seen || !palpated);

  const handleWildGooseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = wildGooseInput.trim();
    if (!trimmed) return;
    if (requestedView) return openView(requestedView);
    onRunWildGoose(
      `Extra Check: ${trimmed}`,
      `${trimmed}: ${caseFile.wild_goose_chase_defaults}`,
      1,
    );
    setWildGooseInput('');
    setExtraCheckOpen(false);
  };

  const handleBedsideObsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = bedsideObsInput.trim();
    if (!trimmed) return;
    onLogFreeBedsideObservation(trimmed);
    setBedsideObsInput('');
  };

  const lensSubtitle =
    activeLens === 'bedside'
      ? 'Select the patient image to inspect full screen'
      : activeLens === 'focused'
        ? (inspectingMaya ? equippedGate.label : PLAIN_TOOL_TITLES[equippedGate.tool_id]?.subtitle) ?? 'Focused Examination / Zoom Lens'
        : uiStage >= 3
          ? 'Lab Results & Prior Record Trends'
          : 'Ordered Lab & Test Results';

  const equippedPlainName =
    (inspectingMaya ? equippedGate.label : PLAIN_TOOL_TITLES[equippedGate.tool_id]?.title) ?? equippedGate.label;

  const bedsideSrc = resolveCaseMediaUrl(caseFile.sensory_media.patient_visual);
  const otoscopeSrc = resolveCaseMediaUrl(
    earSide === 'right'
      ? caseFile.sensory_media.exam_overlays.otoscope_right
      : caseFile.sensory_media.exam_overlays.otoscope_left,
  );

  // Only allow scrolling on Lab & Test Results when list grows long; Bedside & Focused fit to viewport!
  const allowScroll = inspecting || isMaya || activeLens === 'labs' || (activeLens === 'focused' && equippedGate.tool_id === 'stethoscope');

  return (
    <main id="ehr-main" className="journal-panel" tabIndex={-1} aria-label="Active View">
      <div className="panel-ornate-header">
        <LeafSprig className="leaf-sprig--left" />
        <h2 className="panel-ornate-title">Active View</h2>
        <p className="panel-ornate-sub">{lensSubtitle}</p>
        <LeafSprig flip className="leaf-sprig--right" />
      </div>

      {/* Mutually Exclusive Competing Lenses */}
      <div className="lens-tabs" role="tablist" aria-label="Active clinical lenses">
        <button
          id="lens-bedside"
          role="tab"
          type="button"
          className="lens-tab"
          aria-selected={activeLens === 'bedside'}
          onClick={() => onChangeLens('bedside')}
        >
          <Eye size={14} aria-hidden="true" />
          <span>Bedside Room</span>
        </button>

        <button
          id="lens-focused"
          role="tab"
          type="button"
          className="lens-tab"
          aria-selected={activeLens === 'focused'}
          onClick={() => onChangeLens('focused')}
        >
          <Stethoscope size={14} aria-hidden="true" />
          <span>
            {equippedGate.tool_id === 'otoscope' ? 'Focused Ear Exam' : inspectingMaya ? 'Throat & neck' : 'Focused Exam'}
          </span>
        </button>

        {uiStage >= 2 && (
          <button
            id="lens-labs"
            role="tab"
            type="button"
            className="lens-tab"
            aria-selected={activeLens === 'labs'}
            onClick={() => onChangeLens('labs')}
          >
            {uiStage >= 3 ? (
              <TrendingUp size={14} aria-hidden="true" />
            ) : (
              <FlaskConical size={14} aria-hidden="true" />
            )}
            <span>{uiStage >= 3 ? 'Labs & Prior Record' : 'Lab & Test Results'}</span>
          </button>
        )}
      </div>

      <div className={`active-lens-body ${allowScroll ? 'active-lens-body--scroll' : ''}`}>
        {/* LENS 1: Bedside Room — Fitted to frame with ZERO scrollbar + click-to-zoom full screen */}
        {activeLens === 'bedside' && (
          <div className="bedside-fit-layout">
            {(() => {
              const ptContact = caseFile.contacts.find((c) => c.id === 'patient_leo');
              const cgContact = caseFile.contacts.find((c) => c.id === 'mom_elena');
              const roomMatch = caseFile.subtitle?.match(/Room\s+\d+/i);
              const roomLabel = roomMatch ? `In ${roomMatch[0]}` : 'In Room';
              return (
                <div className="room-presence-strip" role="group" aria-label={`People ${roomLabel}`}>
                  <span className="room-presence-label">{roomLabel}</span>
                  <button
                    type="button"
                    className={`room-person-pill${
                      activeCastId === 'patient_leo' ? ' room-person-pill--active' : ''
                    }`}
                    aria-pressed={activeCastId === 'patient_leo'}
                    onClick={() => onSelectRoomPerson?.('patient_leo')}
                  >
                    <CharacterPortrait id="patient_leo" size={20} />
                    <span>
                      {ptContact?.name ?? caseFile.patient.name} ({caseFile.patient.age} · Patient)
                    </span>
                  </button>
                  {cgContact && (
                    <button
                      type="button"
                      className={`room-person-pill${
                        activeCastId === 'mom_elena' ? ' room-person-pill--active' : ''
                      }`}
                      aria-pressed={activeCastId === 'mom_elena'}
                      onClick={() => onSelectRoomPerson?.('mom_elena')}
                    >
                      <CharacterPortrait id="mom_elena" size={20} />
                      <span>
                        {cgContact.name} ({cgContact.role.split('/')[0].trim()})
                      </span>
                    </button>
                  )}
                </div>
              );
            })()}

            {bedsideSrc && (
              <button
                type="button"
                className="clickable-media-btn"
                aria-label="Inspect bedside patient scene full screen"
                onClick={() =>
                  onOpenLightbox({
                    src: bedsideSrc,
                    alt: caseFile.sensory_media.patient_visual_alt,
                    title: 'Bedside observation',
                    caption: 'Unlabelled patient scene — click image to toggle 1.6× zoom.',
                  })
                }
              >
                <img src={bedsideSrc} alt={caseFile.sensory_media.patient_visual_alt} />
                <span className="media-zoom-badge">
                  <Maximize2 size={11} aria-hidden="true" />
                  <span>Full screen</span>
                </span>
              </button>
            )}

            <div className="bedside-controls-strip">
              <form
                style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}
                onSubmit={handleBedsideObsSubmit}
              >
                <label htmlFor="bedside-observation-input" className="visually-hidden">
                  Describe what you notice in the patient photo
                </label>
                <div className="input-with-mic" style={{ flex: '1 1 200px' }}>
                  <input
                    id="bedside-observation-input"
                    type="text"
                    className="text-input"
                    placeholder="Describe what you notice in the patient photo…"
                    value={bedsideObsInput}
                    onChange={(e) => setBedsideObsInput(e.target.value)}
                  />
                  <DictationMicButton
                    value={bedsideObsInput}
                    onChange={setBedsideObsInput}
                    ariaLabel="Dictate bedside observation"
                    compact
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn--sm btn--primary"
                  disabled={!bedsideObsInput.trim()}
                >
                  <Check size={12} aria-hidden="true" />
                  <span>Log Observation</span>
                </button>
              </form>

              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                {!revealedInterpretations.has('bedside:cues') && (
                  <button
                    type="button"
                    className="btn btn--sm btn--ghost"
                    onClick={() => {
                      const summary = caseFile.sensory_media.bedside_cues
                        .map((c) => `${c.label} (${c.clinical_note})`)
                        .join('; ');
                      onRequestInterpretation(
                        'inspection_general',
                        'bedside:cues',
                        'Bedside Observation',
                        `Take a close look at posture, face, and breathing work: ${summary}. I've opened the guided observation checklist in the Room panel if you'd like to log them directly.`,
                      );
                    }}
                  >
                    <HelpCircle size={12} aria-hidden="true" />
                    <span>Ask Dr. Chen what to look for</span>
                  </button>
                )}

                {caseFile.delivery && <button type="button" className="btn btn--sm btn--primary" onClick={()=>openView(caseFile.delivery!.exam.area)}>Examine {caseFile.delivery.exam.area}</button>}
                {rosa && <button type="button" className="btn btn--sm btn--primary"
                  onClick={() => openView('legs')}>Examine lower legs</button>}
                {isMaya && <button type="button" className="btn btn--sm btn--primary"
                  onClick={() => openView('throat')}>Examine throat and neck</button>}
                <button
                  type="button"
                  className="btn btn--sm"
                  aria-expanded={extraCheckOpen}
                  onClick={() => setExtraCheckOpen((prev) => !prev)}
                >
                  <span>Check other area</span>
                  {extraCheckOpen ? (
                    <ChevronUp size={12} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={12} aria-hidden="true" />
                  )}
                </button>
              </div>

              {revealedInterpretations.has('bedside:cues') && (
                <div style={{ display: 'grid', gap: '0.38rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.32rem', alignItems: 'center' }}>
                    {caseFile.sensory_media.bedside_cues.map((cue) => {
                      const active = spottedCues.includes(cue.id);
                      return (
                        <button
                          key={cue.id}
                          type="button"
                          className={`btn btn--sm ${active ? 'btn--primary' : ''}`}
                          aria-pressed={active}
                          onClick={() => onToggleCue(cue.id)}
                        >
                          {active && <Check size={11} aria-hidden="true" />}
                          <span>{cue.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className="record-action-btn"
                    style={{ minBlockSize: '33px' }}
                    disabled={spottedCues.length === 0}
                    onClick={onRecordBedsideCues}
                  >
                    <Check size={14} aria-hidden="true" />
                    <span>
                      {spottedCues.length === 0
                        ? 'Select guided hints above to log to Case Notes'
                        : `Record ${spottedCues.length} Hint${spottedCues.length > 1 ? 's' : ''} to Case Notes`}
                    </span>
                  </button>
                </div>
              )}

              {extraCheckOpen && (
                <div className="box" style={{ padding: '0.52rem 0.65rem', borderStyle: 'dashed' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginBlockEnd: '0.38rem' }}>
                    {isMaya && mayaViews.map(view => (
                      <button key={view.area} type="button" className="btn btn--sm"
                        onClick={() => openView(view.area)}>
                        {view.title}{view.extraMinutes && ' (preview)'}
                      </button>
                    ))}
                    {caseFile.wild_goose_options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className="btn btn--sm"
                        onClick={() => {
                          onRunWildGoose(opt.label, opt.finding, opt.time_cost_minutes);
                          setExtraCheckOpen(false);
                        }}
                      >
                        {opt.label} ({opt.time_cost_minutes}m)
                      </button>
                    ))}
                  </div>
                  <form style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }} onSubmit={handleWildGooseSubmit}>
                    <label htmlFor="bedside-extra-check" className="visually-hidden">
                      Inspect another area
                    </label>
                    <div className="input-with-mic">
                      <input
                        id="bedside-extra-check"
                        type="text"
                        className="text-input"
                        placeholder="Custom check (e.g., skin rash, neck nodes)…"
                        value={wildGooseInput}
                        onChange={(e) => setWildGooseInput(e.target.value)}
                      />
                      <DictationMicButton
                        value={wildGooseInput}
                        onChange={setWildGooseInput}
                        ariaLabel="Dictate custom area to inspect"
                        compact
                      />
                    </div>
                    <button type="submit" className="btn btn--sm">
                      <Search size={12} aria-hidden="true" />
                      <span>{requestedView ? 'View' : '1m'}</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}

        {/* LENS 2: Focused Exam — Fitted to frame with ZERO scrollbar + click lens for full-screen zoom */}
        {activeLens === 'focused' && (
          <div className="focused-lens-stage">
            {equippedGate.tool_id === 'otoscope' ? (
              <>
                <div className="lens-side-toggle" role="group" aria-label="Choose ear to inspect">
                  <button
                    type="button"
                    className={`btn btn--sm ${earSide === 'right' ? 'btn--ochre' : 'btn--ghost'}`}
                    aria-pressed={earSide === 'right'}
                    onClick={() => setEarSide('right')}
                  >
                    Right Ear (Sore)
                  </button>
                  <button
                    type="button"
                    className={`btn btn--sm ${earSide === 'left' ? 'btn--primary' : 'btn--ghost'}`}
                    aria-pressed={earSide === 'left'}
                    onClick={() => setEarSide('left')}
                  >
                    Left Ear (Baseline)
                  </button>
                </div>

                <div className="zoom-circle-wrap">
                  {otoscopeSrc && (
                    <button
                      type="button"
                      className="zoom-circle-trigger"
                      aria-label={`Inspect ${earSide} ear exam full screen`}
                      onClick={() =>
                        onOpenLightbox({
                          src: otoscopeSrc,
                          alt:
                            earSide === 'right'
                              ? 'Unlabelled Ear Scope view of right tympanic membrane'
                              : 'Unlabelled Ear Scope view of left tympanic membrane',
                          title:
                            earSide === 'right'
                              ? 'Right Ear Canal & Drum (Ear Scope)'
                              : 'Left Ear Canal & Drum (Healthy Baseline)',
                          caption: 'Unlabelled close-up — click image to toggle 1.6× zoom.',
                        })
                      }
                    >
                      <img
                        className="zoom-circle-img"
                        src={otoscopeSrc}
                        alt={
                          earSide === 'right'
                            ? "Unlabelled circular Ear Scope view of right ear canal and eardrum"
                            : "Unlabelled circular Ear Scope view of left ear canal and eardrum"
                        }
                      />
                      <span className="media-zoom-badge" style={{ insetBlockEnd: '12px', insetInlineEnd: '12px' }}>
                        <Maximize2 size={11} aria-hidden="true" />
                        <span>Zoom</span>
                      </span>
                    </button>
                  )}

                  <div className="lens-caption-plaque">
                    <div className="lens-caption-title">
                      {earSide === 'right' ? 'Right Ear Canal & Drum' : 'Left Ear Canal & Drum'}
                    </div>
                    <div className="lens-caption-sub">
                      {revealedInterpretations.has(`otoscope:${earSide}`)
                        ? earSide === 'right'
                          ? 'Bulging, red eardrum with amber fluid behind it'
                          : 'Pearly-gray clear eardrum with sharp cone of light'
                        : 'Unlabelled view — inspect closely or ask Dr. Chen to interpret'}
                    </div>
                  </div>
                </div>
              </>
            ) : equippedGate.tool_id === 'stethoscope' ? (
              <div style={{ inlineSize: '100%', textAlign: 'start', display: 'grid', gap: '0.55rem' }}>
                <div className="box" style={{ padding: '0.6rem 0.72rem' }}>
                  <p className="section-kicker">Stethoscope Placement</p>
                  <p style={{ margin: '0.15rem 0 0', fontSize: '0.8rem' }}>
                    <GlossaryText
                      text={equippedGate.placement_micro_step}
                      terms={caseFile.glossary_terms}
                      onSelectTerm={onSelectTerm}
                    />
                  </p>
                </div>

                {Object.entries(caseFile.sensory_media.auscultation_audio).map(
                  ([zoneKey, zone]) => {
                    const preset = zoneKey === 'lungs' ? lungPreset(zone.file, caseFile.patient.vitals.rr) : zone.file;
                    const isPatient = activeAudio === preset;
                    const isBase = activeAudio === zone.baseline_comparison;
                    const revealKey = `stethoscope:${zoneKey}`;
                    const isInterpreted = revealedInterpretations.has(revealKey);
                    return (
                      <div key={zoneKey} className="box box--jade" style={{ padding: '0.6rem 0.72rem' }}>
                        <strong style={{ fontSize: '0.83rem' }}>
                          <GlossaryText
                            text={zone.label}
                            terms={caseFile.glossary_terms}
                            onSelectTerm={onSelectTerm}
                          />
                        </strong>
                        <p
                          style={{
                            margin: '0.15rem 0 0.38rem',
                            fontSize: '0.77rem',
                            color: isInterpreted ? 'var(--ink)' : 'var(--ink-muted)',
                            fontStyle: isInterpreted ? 'normal' : 'italic',
                          }}
                        >
                          {isInterpreted ? (
                            <GlossaryText
                              text={isBase ? zone.baseline_description : zone.patient_description}
                              terms={caseFile.glossary_terms}
                              onSelectTerm={onSelectTerm}
                            />
                          ) : (
                            'Listen to the patient and compare against the normal baseline to form your own impression.'
                          )}
                        </p>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className={`btn btn--sm ${isPatient ? 'btn--primary' : ''}`}
                            aria-pressed={isPatient}
                            onClick={() => handleToggleAudio(preset)}
                          >
                            {isPatient ? <VolumeX size={12} aria-hidden="true" /> : <Volume2 size={12} aria-hidden="true" />}
                            <span>{isPatient ? 'Stop Patient' : 'Listen to Patient'}</span>
                          </button>
                          <button
                            type="button"
                            className={`btn btn--sm ${isBase ? 'btn--primary' : ''}`}
                            aria-pressed={isBase}
                            onClick={() => handleToggleAudio(zone.baseline_comparison)}
                          >
                            {isBase ? <VolumeX size={12} aria-hidden="true" /> : <Volume2 size={12} aria-hidden="true" />}
                            <span>{isBase ? 'Stop Baseline' : 'Normal Baseline'}</span>
                          </button>
                          {!isInterpreted && (
                            <button
                              type="button"
                              className="btn btn--sm btn--ghost"
                              onClick={() =>
                                onRequestInterpretation(
                                  'stethoscope',
                                  revealKey,
                                  zone.label,
                                  `${zone.label}: ${zone.patient_description}`,
                                )
                              }
                            >
                              <HelpCircle size={12} aria-hidden="true" />
                              <span>Ask Dr. Chen to interpret</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  },
                )}
              </div>
            ) : (
              <div style={{ inlineSize: '100%', textAlign: 'start', display: 'grid', gap: '0.55rem' }}>
                <div className="box">
                  {inspecting && <ExamView key={caseFile.case_id + examArea}
                    caseId={caseFile.case_id} area={examArea} choose={openView}
                    zoom={onOpenLightbox} palpated={palpated || toolDone}
                    onPalpate={() => setPalpated(true)} />}
                  {!extra && <>
                  <p className="section-kicker">Bedside Placement Step</p>
                  <h3 className="section-heading">{equippedPlainName}</h3>
                  <p style={{ margin: '0.15rem 0 0', fontSize: '0.84rem' }}>
                    <GlossaryText
                      text={equippedGate.placement_micro_step}
                      terms={caseFile.glossary_terms}
                      onSelectTerm={onSelectTerm}
                    />
                  </p>
                  {equippedGate.tool_id === 'vitals_temp' && (
                    <div
                      style={{
                        marginBlockStart: '0.65rem',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        background: 'var(--paper-soft, rgba(0,0,0,0.03))',
                        border: '1px solid var(--border-subtle, rgba(0,0,0,0.1))',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                      }}
                    >
                      <div>
                        <span className="section-kicker" style={{ display: 'block' }}>Digital Thermometer Reading</span>
                        <strong style={{ fontSize: '1.15rem' }}>
                          {toolDone || measuredVitals.temp ? caseFile.patient.vitals.temp : '— °C (not yet measured)'}
                        </strong>
                      </div>
                      {!toolDone && (
                        <button
                          type="button"
                          className="btn btn--sm btn--primary"
                          onClick={() => onPerformAndRecordTool(equippedGate)}
                        >
                          Take Temperature
                        </button>
                      )}
                    </div>
                  )}
                  {equippedGate.tool_id === 'vitals_bp' && (
                    <div
                      style={{
                        marginBlockStart: '0.65rem',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        background: 'var(--paper-soft, rgba(0,0,0,0.03))',
                        border: '1px solid var(--border-subtle, rgba(0,0,0,0.1))',
                        display: 'grid',
                        gap: '0.45rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                        <span className="section-kicker">Vital Signs Monitor</span>
                        {!toolDone && (
                          <button
                            type="button"
                            className="btn btn--sm btn--primary"
                            onClick={() => onPerformAndRecordTool(equippedGate)}
                          >
                            Measure Vitals
                          </button>
                        )}
                      </div>
                      {toolDone || measuredVitals.bp ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '0.4rem', fontSize: '0.84rem' }}>
                          <div><span style={{ color: 'var(--ink-muted)' }}>BP:</span> <strong>{caseFile.patient.vitals.bp}</strong></div>
                          <div><span style={{ color: 'var(--ink-muted)' }}>HR:</span> <strong>{caseFile.patient.vitals.hr}</strong></div>
                          <div><span style={{ color: 'var(--ink-muted)' }}>RR:</span> <strong>{caseFile.patient.vitals.rr}</strong></div>
                          <div><span style={{ color: 'var(--ink-muted)' }}>SpO₂:</span> <strong>{caseFile.patient.vitals.spo2}</strong></div>
                          <div><span style={{ color: 'var(--ink-muted)' }}>Weight:</span> <strong>{caseFile.patient.vitals.weight}</strong></div>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                          Click <strong>Measure Vitals</strong> to take blood pressure, pulse, respiratory rate, SpO₂, and weight.
                        </span>
                      )}
                    </div>
                  )}
                  </>}
                </div>

                {!extra && (() => {
                  const hideRationaleByDefault =
                    uiStage >= 2 || (toolSkill?.level ?? 1) >= 2;
                  const rationaleRevealKey = `rationale:${equippedGate.tool_id}`;
                  const showRationale =
                    !hideRationaleByDefault ||
                    revealedInterpretations.has(rationaleRevealKey);
                  return (
                    <div className="box box--jade">
                      <p className="section-kicker" style={{ color: 'var(--jade)' }}>
                        Why This Matters Now
                      </p>
                      {showRationale ? (
                        <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem' }}>
                          <GlossaryText
                            text={equippedGate.patient_specific_rationale}
                            terms={caseFile.glossary_terms}
                            onSelectTerm={onSelectTerm}
                          />
                        </p>
                      ) : (
                        <button
                          type="button"
                          className="btn btn--sm btn--ghost"
                          style={{ marginBlockStart: '0.2rem', paddingInline: 0 }}
                          onClick={() =>
                            onRequestInterpretation(
                              equippedGate.tool_id,
                              rationaleRevealKey,
                              equippedPlainName,
                              equippedGate.patient_specific_rationale,
                            )
                          }
                        >
                          <HelpCircle size={12} aria-hidden="true" />
                          <span>Ask Dr. Chen why this matters</span>
                        </button>
                      )}
                    </div>
                  );
                })()}

                {!extra && toolDone && (
                  <div
                    className={`box ${
                      equippedGate.status === 'abnormal' ? 'box--ochre' : 'box--jade'
                    }`}
                  >
                    <p className="section-kicker">Measured Result</p>
                    <strong style={{ fontSize: '0.85rem' }}>
                      <GlossaryText
                        text={equippedGate.finding_summary}
                        terms={caseFile.glossary_terms}
                        onSelectTerm={onSelectTerm}
                      />
                    </strong>
                  </div>
                )}
              </div>
            )}

            {/* Direct Single-Click Record to Case Notes (Always visible above the fold!) */}
            <div className="focused-bottom-actions">
              {extra ? <button type="button" className="record-action-btn"
                disabled={findings.some(f => f.label === 'Inspect ' + examArea)}
                onClick={() => onRunWildGoose('Inspect ' + examArea, examInfo(caseFile.case_id, examArea).description, 1)}>
                {findings.some(f => f.label === 'Inspect ' + examArea) ? 'Recorded' : 'Record observation (1 min)'}
              </button> : incomplete ? <button type="button" className="record-action-btn"
                onClick={() => openView(!seen ? 'throat' : 'neck')}>
                {!seen ? 'Inspect tonsils and uvula' : 'Check neck nodes before recording'}
              </button> : <>
              <button
                type="button"
                className={`record-action-btn ${toolDone ? 'record-action-btn--done' : ''}`}
                onClick={() => onPerformAndRecordTool(equippedGate)}
              >
                <Check size={14} aria-hidden="true" />
                <span>
                  {toolDone
                    ? `Recorded in Case Notes: ${equippedGate.finding_summary}`
                    : needsRationale
                      ? `Explain to Dr. Chen & Record (${equippedGate.time_cost_minutes}m)`
                      : `Record to Case Notes: ${equippedPlainName} (${equippedGate.time_cost_minutes}m)`}
                </span>
              </button>

              <div className="equipped-footer-note">
                Equipped: <strong>{equippedPlainName}</strong>
                {equippedSlotNumber ? ` (Hotbar [${equippedSlotNumber}])` : ''}
                {equippedGate.tool_id === 'otoscope' &&
                  !revealedInterpretations.has(`otoscope:${earSide}`) && (
                    <>
                      {' '}·{' '}
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        style={{ minBlockSize: '20px', padding: '0 0.25rem', fontSize: '0.71rem' }}
                        onClick={() =>
                          onRequestInterpretation(
                            'otoscope',
                            `otoscope:${earSide}`,
                            earSide === 'right' ? 'Right Ear Exam' : 'Left Ear Exam',
                            earSide === 'right'
                              ? 'Right Ear Exam: Bulging, red (erythematous) tympanic membrane with amber fluid behind it and a distorted cone of light.'
                              : 'Left Ear Exam (Baseline): Pearly-gray translucent tympanic membrane with a crisp cone of light and no bulging.',
                          )
                        }
                      >
                        Ask Dr. Chen to interpret
                      </button>
                    </>
                  )}
              </div>
              </>}
            </div>
          </div>
        )}

        {/* LENS 3: Lab & Test Results (+ Stage 3-4 Prior Record Trends) */}
        {activeLens === 'labs' && uiStage >= 2 && (
          <div style={{ display: 'grid', gap: '0.7rem' }}>
            {labFindings.length === 0 ? (
              <div className="catalog-locked-card" style={{ display: 'grid', gap: '0.45rem', justifyItems: 'start' }}>
                <strong>No lab or imaging tests ordered yet.</strong>
                <span>
                  Open <strong>All Tests &amp; Labs</strong> below only if you need a tie-breaker test.
                </span>
                <button type="button" className="btn btn--sm btn--primary" onClick={onOpenCatalog}>
                  Open All Tests &amp; Labs
                </button>
              </div>
            ) : (
              labFindings.map((f) => {
                const logged = recordedNoteIds.has(f.toolId);
                return (
                  <article
                    key={`${f.toolId}-${f.measuredAtMin}`}
                    className={`box ${f.status === 'abnormal' ? 'box--ochre' : 'box--jade'}`}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.4rem' }}>
                      <strong style={{ fontSize: '0.86rem' }}>
                        <GlossaryText
                          text={f.label}
                          terms={caseFile.glossary_terms}
                          onSelectTerm={onSelectTerm}
                        />
                      </strong>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                        {f.measuredAtMin}m
                      </span>
                    </div>
                    <p style={{ margin: '0.2rem 0 0.45rem', fontSize: '0.8rem' }}>
                      <GlossaryText
                        text={f.detail}
                        terms={caseFile.glossary_terms}
                        onSelectTerm={onSelectTerm}
                      />
                    </p>
                    <button
                      type="button"
                      className="btn btn--sm"
                      disabled={logged}
                      onClick={() => onRecordLabToNotes(f)}
                    >
                      <Check size={12} aria-hidden="true" />
                      <span>{logged ? 'Recorded in Case Notes' : 'Record to Case Notes'}</span>
                    </button>
                  </article>
                );
              })
            )}

            {uiStage >= 3 && (
              <>
                <div className="box">
                  <p className="section-kicker">Prior Record · Vital Signs Trend</p>
                  <table className="trend-table">
                    <thead>
                      <tr>
                        <th scope="col">Time</th>
                        <th scope="col">Temp</th>
                        <th scope="col">Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>05:00 Home</td>
                        <td>~39.0°C est.</td>
                        <td>
                          <GlossaryText
                            text="Ibuprofen given"
                            terms={caseFile.glossary_terms}
                            onSelectTerm={onSelectTerm}
                          />
                        </td>
                      </tr>
                      <tr>
                        <td>08:42 Triage</td>
                        <td style={{ color: 'var(--ochre)', fontWeight: 700 }}>Battery dead</td>
                        <td>Left blank</td>
                      </tr>
                      <tr>
                        <td><strong>Now</strong></td>
                        <td style={{ color: measuredVitals.temp ? 'var(--ochre)' : 'var(--ink-subtle)', fontWeight: 700 }}>
                          {measuredVitals.temp ?? 'Not measured'}
                        </td>
                        <td>Alert · guarding right ear</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="box box--ochre">
                  <p className="section-kicker" style={{ color: 'var(--ochre)' }}>
                    What Has Already Been Tried
                  </p>
                  <p style={{ margin: '0.18rem 0 0', fontSize: '0.8rem' }}>
                    <GlossaryText
                      text="Children's Ibuprofen (05:00 a.m.): Helped briefly (~4 hrs); fever breaking back through. No ear drops attempted."
                      terms={caseFile.glossary_terms}
                      onSelectTerm={onSelectTerm}
                    />
                  </p>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
};
