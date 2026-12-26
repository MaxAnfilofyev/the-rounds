import React, { useState } from 'react';
import {
  Activity,
  Check,
  Eye,
  HeartPulse,
  Search,
  Stethoscope,
  Thermometer,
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
import { auscultationSynth } from '../lib/auscultationAudio';
import { resolveCaseMediaUrl } from '../lib/mediaRegistry';
import { GlossaryText } from './GlossaryText';

interface BedsideViewTabProps {
  caseFile: CaseFile;
  playerState: PlayerState;
  measuredVitals: Record<string, string>;
  findings: ChartFinding[];
  spottedCues: string[];
  onToggleCue: (cueId: string) => void;
  onSelectTool: (gate: ToolMasteryGate) => void;
  onRunWildGoose: (label: string, finding: string, minutes: number) => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

const VITAL_SLOTS: { key: string; label: string }[] = [
  { key: 'temp', label: 'Temp' },
  { key: 'hr', label: 'Heart Rate' },
  { key: 'bp', label: 'Blood Pressure' },
  { key: 'rr', label: 'Resp Rate' },
  { key: 'spo2', label: 'SpO₂' },
  { key: 'weight', label: 'Weight' },
];

export const BedsideViewTab: React.FC<BedsideViewTabProps> = ({
  caseFile,
  playerState,
  measuredVitals,
  findings,
  spottedCues,
  onToggleCue,
  onSelectTool,
  onRunWildGoose,
  onSelectTerm,
}) => {
  const [showOtoscopeNotes, setShowOtoscopeNotes] = useState(false);
  const [activeAudio, setActiveAudio] = useState<string | null>(null);
  const [customExamInput, setCustomExamInput] = useState('');

  const measuredCount = Object.keys(measuredVitals).length;
  const completedToolIds = new Set(findings.map((f) => f.toolId));

  const handleToggleAudio = (preset: string) => {
    const playing = auscultationSynth.play(preset, () => setActiveAudio(null));
    setActiveAudio(playing ? preset : null);
  };

  const handleCustomWildGoose = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customExamInput.trim();
    if (!trimmed) return;
    onRunWildGoose(
      `Custom Check: ${trimmed}`,
      `${trimmed}: ${caseFile.wild_goose_chase_defaults}`,
      1,
    );
    setCustomExamInput('');
  };

  const getToolIcon = (toolId: string) => {
    switch (toolId) {
      case 'vitals_temp':
        return <Thermometer size={16} aria-hidden="true" />;
      case 'vitals_bp':
        return <HeartPulse size={16} aria-hidden="true" />;
      case 'otoscope':
        return <Eye size={16} aria-hidden="true" />;
      case 'stethoscope':
        return <Stethoscope size={16} aria-hidden="true" />;
      default:
        return <Activity size={16} aria-hidden="true" />;
    }
  };

  return (
    <div>
      <div className="bedside-grid">
        {/* Left Column: Unlabelled Patient Visual + Bedside Observation Cues */}
        <div>
          <p className="section-kicker">Bedside Observation · Unlabelled Scene</p>
          <figure className="patient-figure">
            {caseFile.sensory_media.patient_visual && (
              <img
                src={resolveCaseMediaUrl(caseFile.sensory_media.patient_visual)}
                alt={caseFile.sensory_media.patient_visual_alt}
              />
            )}
            <figcaption>
              <span>Observe posture, expression, and subtle cues before reaching for tools.</span>
              <span className="meta-chip meta-chip--mono">
                {spottedCues.length}/{caseFile.sensory_media.bedside_cues.length} noted
              </span>
            </figcaption>
          </figure>

          <div className="cue-checklist">
            <p className="section-kicker">Log Your Visual Observations</p>
            <div className="cue-buttons">
              {caseFile.sensory_media.bedside_cues.map((cue) => {
                const active = spottedCues.includes(cue.id);
                return (
                  <button
                    key={cue.id}
                    type="button"
                    className="cue-chip"
                    aria-pressed={active}
                    onClick={() => onToggleCue(cue.id)}
                  >
                    {active && <Check size={14} aria-hidden="true" />}
                    <span>{cue.label}</span>
                  </button>
                );
              })}
            </div>
            {spottedCues.length > 0 && (
              <ul className="soap-list" style={{ marginBlockStart: '0.65rem' }}>
                {caseFile.sensory_media.bedside_cues
                  .filter((c) => spottedCues.includes(c.id))
                  .map((c) => (
                    <li key={c.id} style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                      <GlossaryText
                        text={c.clinical_note}
                        terms={caseFile.glossary_terms}
                        onSelectTerm={onSelectTerm}
                      />
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right Column: Blank Fresh-Intake Vitals + Stage 1 Starter Tray */}
        <div>
          <div className="vitals-panel">
            <div className="vitals-header">
              <div>
                <p className="section-kicker" style={{ margin: 0 }}>
                  Live Chart Vitals · Fresh Intake
                </p>
                <p style={{ margin: '0.1rem 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  {measuredCount === 0
                    ? 'Blank intake sheet — measure vitals manually below.'
                    : `${measuredCount} of ${VITAL_SLOTS.length} vitals recorded in chart.`}
                </p>
              </div>
              <span
                className={`meta-chip meta-chip--mono ${
                  measuredCount === 0 ? '' : 'meta-chip--jade'
                }`}
              >
                {measuredCount}/{VITAL_SLOTS.length}
              </span>
            </div>

            <div className="vitals-grid">
              {VITAL_SLOTS.map((slot) => {
                const val = measuredVitals[slot.key];
                const isAbnormal = slot.key === 'temp' && Boolean(val);
                return (
                  <div
                    key={slot.key}
                    className={`vital-cell ${
                      isAbnormal
                        ? 'vital-cell--abnormal'
                        : val
                          ? 'vital-cell--filled'
                          : ''
                    }`}
                  >
                    <span className="vital-label">{slot.label}</span>
                    {val ? (
                      <span className="vital-value">{val}</span>
                    ) : (
                      <span className="vital-value vital-value--blank">— Blank</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="starter-tray">
            <p className="section-kicker">Stage 1 Starter Tray · Solo Hands-On</p>
            <p style={{ margin: '0.1rem 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Perform checks directly with micro-step placement prompts. Skills unlock delegation after rationale passes.
            </p>

            <div className="tool-list">
              {caseFile.tool_mastery_gates.map((gate) => {
                const isDone = completedToolIds.has(gate.tool_id);
                const skill = playerState.skills[gate.tool_id];
                const needsRefresher = Boolean(skill?.refresher_reason);
                const effLevel = skill?.effective_level ?? 1;
                const isMastered = skill?.delegation_unlocked;

                return (
                  <div
                    key={gate.tool_id}
                    className={`tool-row ${
                      isDone
                        ? 'tool-row--done'
                        : needsRefresher
                          ? 'tool-row--refresher'
                          : ''
                    }`}
                  >
                    <div className="tool-meta">
                      <div className="tool-title-line">
                        {getToolIcon(gate.tool_id)}
                        <span className="tool-name">{gate.label}</span>
                        <span
                          className={`skill-level-pill ${
                            needsRefresher
                              ? 'skill-level-pill--refresher'
                              : isMastered
                                ? 'skill-level-pill--mastered'
                                : ''
                          }`}
                        >
                          {needsRefresher
                            ? 'Refresher'
                            : isMastered
                              ? 'L3 Mastered'
                              : `L${effLevel} ${effLevel === 1 ? 'Guided' : 'Justify'}`}
                        </span>
                      </div>
                      <span className="tool-sub">
                        {isDone
                          ? gate.finding_summary
                          : `~${gate.time_cost_minutes} sim min · ${
                              needsRefresher
                                ? '1-question Attending refresher active'
                                : 'Manual bedside check'
                            }`}
                      </span>
                    </div>

                    <button
                      type="button"
                      className={`btn btn--sm ${isDone ? '' : 'btn--primary'}`}
                      onClick={() => onSelectTool(gate)}
                    >
                      {isDone ? 'Re-inspect' : 'Perform'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Recorded Physical Findings, Otoscope Close-Ups & Auscultation Audio */}
      <section className="findings-section" aria-labelledby="findings-heading">
        <p className="section-kicker">Bedside Findings Log</p>
        <h2 id="findings-heading" className="section-heading">
          Recorded Exams &amp; Sensory Clues
        </h2>

        {findings.length === 0 ? (
          <div className="catalog-locked-card">
            No physical exams recorded yet. Start with any tool in your Starter Tray above to populate Leo&apos;s fresh-intake chart.
          </div>
        ) : (
          findings.map((finding) => (
            <article
              key={`${finding.toolId}-${finding.measuredAtMin}`}
              className={`finding-card ${
                finding.status === 'abnormal'
                  ? 'finding-card--abnormal'
                  : finding.status === 'normal'
                    ? 'finding-card--normal'
                    : ''
              }`}
            >
              <div className="finding-header">
                <h3 className="finding-title">{finding.label}</h3>
                <span
                  className={`finding-status ${
                    finding.status === 'abnormal'
                      ? 'finding-status--abnormal'
                      : 'finding-status--normal'
                  }`}
                >
                  {finding.isWildGoose
                    ? 'Tangential · Normal'
                    : finding.status === 'abnormal'
                      ? 'Abnormal Clue'
                      : 'Normal / Baseline'}{' '}
                  · {finding.measuredAtMin}m
                </span>
              </div>

              <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--ink)' }}>
                <GlossaryText
                  text={finding.detail}
                  terms={caseFile.glossary_terms}
                  onSelectTerm={onSelectTerm}
                />
              </p>

              {/* Unlabelled Side-by-Side Otoscope Close-Up Overlays */}
              {finding.toolId === 'otoscope' && (
                <div>
                  <div className="otoscope-compare">
                    <figure className="otoscope-lens-card">
                      <img
                        src={resolveCaseMediaUrl(caseFile.sensory_media.exam_overlays.otoscope_left)}
                        alt="Unlabelled circular otoscope view of Leo's left tympanic membrane"
                      />
                      <figcaption>Left Ear (Baseline Comparison)</figcaption>
                      {showOtoscopeNotes && (
                        <p className="otoscope-lens-hint">
                          <GlossaryText
                            text="Pearly-gray, translucent tympanic membrane with crisp triangular cone of light."
                            terms={caseFile.glossary_terms}
                            onSelectTerm={onSelectTerm}
                          />
                        </p>
                      )}
                    </figure>

                    <figure className="otoscope-lens-card">
                      <img
                        src={resolveCaseMediaUrl(caseFile.sensory_media.exam_overlays.otoscope_right)}
                        alt="Unlabelled circular otoscope view of Leo's right tympanic membrane"
                      />
                      <figcaption>Right Ear (Symptomatic Side)</figcaption>
                      {showOtoscopeNotes && (
                        <p className="otoscope-lens-hint">
                          <GlossaryText
                            text="Bulging, opaque tympanic membrane with marked erythema, amber effusion, and obliterated light reflex."
                            terms={caseFile.glossary_terms}
                            onSelectTerm={onSelectTerm}
                          />
                        </p>
                      )}
                    </figure>
                  </div>

                  <div style={{ marginBlockStart: '0.65rem' }}>
                    <button
                      type="button"
                      className="btn btn--sm"
                      onClick={() => setShowOtoscopeNotes((prev) => !prev)}
                      aria-expanded={showOtoscopeNotes}
                    >
                      {showOtoscopeNotes
                        ? 'Hide Clinical Descriptors (Inspect Raw Views)'
                        : 'Reveal Clinical Descriptors Below Lenses'}
                    </button>
                  </div>
                </div>
              )}

              {/* Web Audio Auscultation with Normal Baseline Toggle */}
              {finding.toolId === 'stethoscope' && (
                <div className="auscultation-grid">
                  {Object.entries(caseFile.sensory_media.auscultation_audio).map(
                    ([zoneKey, zone]) => {
                      const isPatientPlaying = activeAudio === zone.file;
                      const isBaselinePlaying = activeAudio === zone.baseline_comparison;
                      return (
                        <div key={zoneKey} className="audio-zone-card">
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{zone.label}</div>
                          <p
                            style={{
                              margin: '0.25rem 0 0',
                              fontSize: '0.78rem',
                              color: 'var(--ink-muted)',
                            }}
                          >
                            {isBaselinePlaying
                              ? zone.baseline_description
                              : zone.patient_description}
                          </p>
                          <div className="audio-controls">
                            <button
                              type="button"
                              className={`btn btn--sm ${isPatientPlaying ? 'btn--primary' : ''}`}
                              onClick={() => handleToggleAudio(zone.file)}
                              aria-pressed={isPatientPlaying}
                            >
                              {isPatientPlaying ? (
                                <VolumeX size={14} aria-hidden="true" />
                              ) : (
                                <Volume2 size={14} aria-hidden="true" />
                              )}
                              <span>{isPatientPlaying ? 'Stop Patient' : 'Play Patient'}</span>
                            </button>

                            <button
                              type="button"
                              className={`btn btn--sm ${isBaselinePlaying ? 'btn--primary' : ''}`}
                              onClick={() => handleToggleAudio(zone.baseline_comparison)}
                              aria-pressed={isBaselinePlaying}
                            >
                              {isBaselinePlaying ? (
                                <VolumeX size={14} aria-hidden="true" />
                              ) : (
                                <Volume2 size={14} aria-hidden="true" />
                              )}
                              <span>
                                {isBaselinePlaying ? 'Stop Baseline' : 'Normal Baseline'}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    },
                  )}
                </div>
              )}
            </article>
          ))
        )}
      </section>

      {/* Open-Ended Wild Goose Chases */}
      <div className="wild-goose-box">
        <p className="section-kicker">Open-Ended Exam · Inspect Any Other System</p>
        <p style={{ margin: '0.1rem 0 0', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
          Nothing is artificially locked out—you may inspect any body system, though tangential checks still spend 1–2 simulated minutes.
        </p>
        <div className="wild-goose-row">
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

        <form className="inline-form-row" onSubmit={handleCustomWildGoose}>
          <label htmlFor="custom-bedside-check" className="visually-hidden">
            Inspect another body area
          </label>
          <input
            id="custom-bedside-check"
            type="text"
            className="text-input"
            style={{ flex: '1 1 220px' }}
            placeholder="Or inspect any other area (e.g., check skin on back, check lymph nodes)..."
            value={customExamInput}
            onChange={(e) => setCustomExamInput(e.target.value)}
          />
          <button type="submit" className="btn btn--sm">
            <Search size={14} aria-hidden="true" />
            <span>Inspect (1m)</span>
          </button>
        </form>
      </div>
    </div>
  );
};
