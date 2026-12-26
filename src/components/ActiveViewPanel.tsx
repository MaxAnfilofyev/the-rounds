import React, { useState } from 'react';
import {
  Check,
  Eye,
  FlaskConical,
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
import { auscultationSynth } from '../lib/auscultationAudio';
import { resolveCaseMediaUrl } from '../lib/mediaRegistry';
import { LeafSprig } from './BotanicalVisuals';
import { GlossaryText } from './GlossaryText';
import type { UiStageTier } from './TopLedgerStrip';

export type ActiveLensId = 'bedside' | 'focused' | 'labs';

interface ActiveViewPanelProps {
  caseFile: CaseFile;
  uiStage: UiStageTier;
  playerState: PlayerState;
  activeLens: ActiveLensId;
  onChangeLens: (lens: ActiveLensId) => void;
  equippedToolId: string;
  equippedSlotNumber: number | null;
  measuredVitals: Record<string, string>;
  findings: ChartFinding[];
  recordedNoteIds: Set<string>;
  spottedCues: string[];
  onToggleCue: (cueId: string) => void;
  onRecordBedsideCues: () => void;
  onPerformAndRecordTool: (gate: ToolMasteryGate) => void;
  onRecordLabToNotes: (finding: ChartFinding) => void;
  onRunWildGoose: (label: string, finding: string, minutes: number) => void;
  onOpenCatalog: () => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

const PLAIN_TOOL_TITLES: Record<string, { title: string; subtitle: string }> = {
  otoscope: { title: 'Ear Exam (Ear Scope)', subtitle: 'Zoomed Tympanic Membrane Lens' },
  stethoscope: { title: 'Listen with Stethoscope', subtitle: 'Lungs & Heart Sound Comparison' },
  vitals_temp: { title: 'Oral Thermometer', subtitle: 'Basic Check · Body Temperature' },
  vitals_bp: { title: 'Vital Signs & Scale Weight', subtitle: 'Blood Pressure, Pulse, Breathing & Weight' },
  inspection_general: { title: 'Head, Neck & Throat Check', subtitle: 'Outer Ear, Behind-Ear Bone & Throat' },
};

export const ActiveViewPanel: React.FC<ActiveViewPanelProps> = ({
  caseFile,
  uiStage,
  playerState,
  activeLens,
  onChangeLens,
  equippedToolId,
  equippedSlotNumber,
  measuredVitals,
  findings,
  recordedNoteIds,
  spottedCues,
  onToggleCue,
  onRecordBedsideCues,
  onPerformAndRecordTool,
  onRecordLabToNotes,
  onRunWildGoose,
  onOpenCatalog,
  onSelectTerm,
}) => {
  const [earSide, setEarSide] = useState<'right' | 'left'>('right');
  const [showLensHint, setShowLensHint] = useState(false);
  const [activeAudio, setActiveAudio] = useState<string | null>(null);
  const [wildGooseInput, setWildGooseInput] = useState('');

  const equippedGate =
    caseFile.tool_mastery_gates.find((g) => g.tool_id === equippedToolId) ??
    caseFile.tool_mastery_gates.find((g) => g.tool_id === 'otoscope') ??
    caseFile.tool_mastery_gates[0];

  const toolDone = findings.some((f) => f.toolId === equippedGate.tool_id);
  const toolSkill = playerState.skills[equippedGate.tool_id];
  const needsRationale =
    !toolDone &&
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

  const handleWildGooseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = wildGooseInput.trim();
    if (!trimmed) return;
    onRunWildGoose(
      `Extra Check: ${trimmed}`,
      `${trimmed}: ${caseFile.wild_goose_chase_defaults}`,
      1,
    );
    setWildGooseInput('');
  };

  const lensSubtitle =
    activeLens === 'bedside'
      ? 'Room 2 · Unlabelled Patient Observation'
      : activeLens === 'focused'
        ? PLAIN_TOOL_TITLES[equippedGate.tool_id]?.subtitle ?? 'Focused Examination / Zoom Lens'
        : uiStage >= 3
          ? 'Lab Results & Prior Record Trends'
          : 'Ordered Lab & Test Results';

  const equippedPlainName =
    PLAIN_TOOL_TITLES[equippedGate.tool_id]?.title ?? equippedGate.label;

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
            {equippedGate.tool_id === 'otoscope' ? 'Focused Ear Exam' : 'Focused Exam'}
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

      <div className="active-lens-body">
        {/* LENS 1: Bedside Room (No duplicate vitals readout — vitals flow to Right Panel) */}
        {activeLens === 'bedside' && (
          <>
            <figure className="bedside-hero-frame">
              {caseFile.sensory_media.patient_visual && (
                <img
                  src={resolveCaseMediaUrl(caseFile.sensory_media.patient_visual)}
                  alt={caseFile.sensory_media.patient_visual_alt}
                />
              )}
              <figcaption>
                <span>Look closely at Leo&apos;s posture &amp; cheeks before picking a tool below.</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
                  {spottedCues.length}/{caseFile.sensory_media.bedside_cues.length} spotted
                </span>
              </figcaption>
            </figure>

            <div className="box">
              <p className="section-kicker">Visual Clues Spotted at Bedside</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.38rem', marginBlock: '0.35rem 0.55rem' }}>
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
                      {active && <Check size={12} aria-hidden="true" />}
                      <span>{cue.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="record-action-btn"
                disabled={spottedCues.length === 0}
                onClick={onRecordBedsideCues}
              >
                <Check size={15} aria-hidden="true" />
                <span>
                  {spottedCues.length === 0
                    ? 'Tap visual clues above to record them to Case Notes'
                    : `Record ${spottedCues.length} Bedside Clue${spottedCues.length > 1 ? 's' : ''} to Case Notes`}
                </span>
              </button>
            </div>

            {/* Open-Ended Wild Goose Checks */}
            <div className="box" style={{ borderStyle: 'dashed' }}>
              <p className="section-kicker">Inspect Any Other Area (Wild Goose Check)</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBlock: '0.35rem 0.45rem' }}>
                {caseFile.wild_goose_options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="btn btn--sm"
                    onClick={() => onRunWildGoose(opt.label, opt.finding, opt.time_cost_minutes)}
                  >
                    {opt.label} ({opt.time_cost_minutes}m)
                  </button>
                ))}
              </div>
              <form style={{ display: 'flex', gap: '0.4rem' }} onSubmit={handleWildGooseSubmit}>
                <label htmlFor="bedside-extra-check" className="visually-hidden">
                  Inspect another body system
                </label>
                <input
                  id="bedside-extra-check"
                  type="text"
                  className="text-input"
                  placeholder="Check anything else (e.g., skin on back, lymph nodes)…"
                  value={wildGooseInput}
                  onChange={(e) => setWildGooseInput(e.target.value)}
                />
                <button type="submit" className="btn btn--sm">
                  <Search size={13} aria-hidden="true" />
                  <span>Check (1m)</span>
                </button>
              </form>
            </div>
          </>
        )}

        {/* LENS 2: Focused Exam (Zoomed Lens for Equipped Hotbar Tool) */}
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
                    Right Ear (Sore Side)
                  </button>
                  <button
                    type="button"
                    className={`btn btn--sm ${earSide === 'left' ? 'btn--primary' : 'btn--ghost'}`}
                    aria-pressed={earSide === 'left'}
                    onClick={() => setEarSide('left')}
                  >
                    Left Ear (Healthy Baseline)
                  </button>
                </div>

                <div className="zoom-circle-wrap">
                  <img
                    className="zoom-circle-img"
                    src={resolveCaseMediaUrl(
                      earSide === 'right'
                        ? caseFile.sensory_media.exam_overlays.otoscope_right
                        : caseFile.sensory_media.exam_overlays.otoscope_left,
                    )}
                    alt={
                      earSide === 'right'
                        ? "Unlabelled circular Ear Scope view of Leo's right ear canal and eardrum"
                        : "Unlabelled circular Ear Scope view of Leo's left ear canal and eardrum"
                    }
                  />
                  <div className="lens-caption-plaque">
                    <div className="lens-caption-title">
                      {earSide === 'right' ? 'Right Ear Canal & Drum' : 'Left Ear Canal & Drum'}
                    </div>
                    <div className="lens-caption-sub">
                      {showLensHint
                        ? earSide === 'right'
                          ? 'Bulging, red eardrum with amber fluid behind it'
                          : 'Pearly-gray clear eardrum with sharp cone of light'
                        : 'Ear Exam (Otoscopy lens — unlabelled)'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn--sm btn--ghost"
                  onClick={() => setShowLensHint((prev) => !prev)}
                >
                  {showLensHint ? 'Hide Visual Hint' : 'Compare Visual Details'}
                </button>
              </>
            ) : equippedGate.tool_id === 'stethoscope' ? (
              <div style={{ inlineSize: '100%', textAlign: 'start', display: 'grid', gap: '0.7rem' }}>
                <div className="box">
                  <p className="section-kicker">How to Place Stethoscope</p>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem' }}>
                    <GlossaryText
                      text={equippedGate.placement_micro_step}
                      terms={caseFile.glossary_terms}
                      onSelectTerm={onSelectTerm}
                    />
                  </p>
                </div>

                {Object.entries(caseFile.sensory_media.auscultation_audio).map(
                  ([zoneKey, zone]) => {
                    const isPatient = activeAudio === zone.file;
                    const isBase = activeAudio === zone.baseline_comparison;
                    return (
                      <div key={zoneKey} className="box box--jade">
                        <strong style={{ fontSize: '0.86rem' }}>{zone.label}</strong>
                        <p style={{ margin: '0.2rem 0 0.45rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                          {isBase ? zone.baseline_description : zone.patient_description}
                        </p>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className={`btn btn--sm ${isPatient ? 'btn--primary' : ''}`}
                            aria-pressed={isPatient}
                            onClick={() => handleToggleAudio(zone.file)}
                          >
                            {isPatient ? <VolumeX size={13} aria-hidden="true" /> : <Volume2 size={13} aria-hidden="true" />}
                            <span>{isPatient ? 'Stop Patient' : 'Listen to Leo'}</span>
                          </button>
                          <button
                            type="button"
                            className={`btn btn--sm ${isBase ? 'btn--primary' : ''}`}
                            aria-pressed={isBase}
                            onClick={() => handleToggleAudio(zone.baseline_comparison)}
                          >
                            {isBase ? <VolumeX size={13} aria-hidden="true" /> : <Volume2 size={13} aria-hidden="true" />}
                            <span>{isBase ? 'Stop Baseline' : 'Normal Baseline'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  },
                )}
              </div>
            ) : (
              <div style={{ inlineSize: '100%', textAlign: 'start', display: 'grid', gap: '0.7rem' }}>
                <div className="box">
                  <p className="section-kicker">Bedside Placement Step</p>
                  <h3 className="section-heading">{equippedPlainName}</h3>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem' }}>
                    <GlossaryText
                      text={equippedGate.placement_micro_step}
                      terms={caseFile.glossary_terms}
                      onSelectTerm={onSelectTerm}
                    />
                  </p>
                </div>

                <div className="box box--jade">
                  <p className="section-kicker" style={{ color: 'var(--jade)' }}>
                    Why This Matters for Leo
                  </p>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem' }}>
                    <GlossaryText
                      text={equippedGate.patient_specific_rationale}
                      terms={caseFile.glossary_terms}
                      onSelectTerm={onSelectTerm}
                    />
                  </p>
                </div>

                {toolDone && (
                  <div
                    className={`box ${
                      equippedGate.status === 'abnormal' ? 'box--ochre' : 'box--jade'
                    }`}
                  >
                    <p className="section-kicker">Measured Result</p>
                    <strong style={{ fontSize: '0.88rem' }}>{equippedGate.finding_summary}</strong>
                    <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem' }}>
                      <GlossaryText
                        text={equippedGate.finding_detail}
                        terms={caseFile.glossary_terms}
                        onSelectTerm={onSelectTerm}
                      />
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Direct Single-Click Record to Case Notes Button (Non-Modal!) */}
            <button
              type="button"
              className={`record-action-btn ${toolDone ? 'record-action-btn--done' : ''}`}
              onClick={() => onPerformAndRecordTool(equippedGate)}
            >
              <Check size={15} aria-hidden="true" />
              <span>
                {toolDone
                  ? `Recorded in Case Notes: ${equippedGate.finding_summary}`
                  : needsRationale
                    ? `Explain to Dr. Chen & Record (${equippedGate.time_cost_minutes}m)`
                    : `Record to Case Notes: ${equippedPlainName} (${equippedGate.time_cost_minutes}m)`}
              </span>
            </button>

            <div className="equipped-footer-note">
              Current tool equipped: <strong>{equippedPlainName}</strong>
              {equippedSlotNumber ? ` (Hotbar [${equippedSlotNumber}])` : ''}
            </div>
          </div>
        )}

        {/* LENS 3: Lab & Test Results (+ Stage 3-4 Prior Record Trends) */}
        {activeLens === 'labs' && uiStage >= 2 && (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {labFindings.length === 0 ? (
              <div className="catalog-locked-card" style={{ display: 'grid', gap: '0.5rem', justifyItems: 'start' }}>
                <strong>No lab or imaging tests ordered yet.</strong>
                <span>
                  For a straightforward ear infection, the Ear Scope exam is often enough. Open{' '}
                  <strong>All Tests &amp; Labs</strong> below if you want a tie-breaker test.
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
                      <strong style={{ fontSize: '0.88rem' }}>{f.label}</strong>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                        {f.measuredAtMin}m
                      </span>
                    </div>
                    <p style={{ margin: '0.22rem 0 0.5rem', fontSize: '0.82rem' }}>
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

            {/* Stage 3-4 Prior Record Trends & Prior Treatments Tried */}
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
                        <td>Ibuprofen given</td>
                      </tr>
                      <tr>
                        <td>08:42 Triage</td>
                        <td style={{ color: 'var(--ochre)', fontWeight: 700 }}>Battery dead</td>
                        <td>Left blank</td>
                      </tr>
                      <tr>
                        <td><strong>Now</strong></td>
                        <td style={{ color: measuredVitals.temp ? 'var(--ochre)' : 'var(--ink-subtle)', fontWeight: 700 }}>
                          {measuredVitals.temp ?? '-- (Check needed)'}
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
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.81rem' }}>
                    <strong>Children&apos;s Ibuprofen (05:00 a.m.):</strong> Helped briefly (~4 hrs); fever breaking back through. No ear drops attempted.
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
