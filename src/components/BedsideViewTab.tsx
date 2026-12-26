import React, { useState } from 'react';
import {
  Check,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  CaseFile,
  ChartFinding,
  GlossaryTerm,
} from '../types/rounds';
import { UNIFIED_CATALOG } from '../data/catalogItems';
import { auscultationSynth } from '../lib/auscultationAudio';
import { resolveCaseMediaUrl } from '../lib/mediaRegistry';
import { GlossaryText } from './GlossaryText';
import type { UiStageTier } from './TopLedgerStrip';

interface BedsideViewTabProps {
  caseFile: CaseFile;
  uiStage: UiStageTier;
  measuredVitals: Record<string, string>;
  findings: ChartFinding[];
  spottedCues: string[];
  onToggleCue: (cueId: string) => void;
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
  uiStage,
  measuredVitals,
  findings,
  spottedCues,
  onToggleCue,
  onRunWildGoose,
  onSelectTerm,
}) => {
  const [showOtoscopeNotes, setShowOtoscopeNotes] = useState(false);
  const [activeAudio, setActiveAudio] = useState<string | null>(null);
  const [customExamInput, setCustomExamInput] = useState('');

  const measuredCount = Object.keys(measuredVitals).length;

  // Bedside View shows physical exams & wild goose findings (labs/imaging live in Stage 2+ Labs tab)
  const labImagingIds = new Set(
    UNIFIED_CATALOG.filter((i) => i.category === 'labs' || i.category === 'imaging').map(
      (i) => i.id,
    ),
  );
  const bedsideFindings = findings.filter((f) => !labImagingIds.has(f.toolId));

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

  return (
    <div>
      <div className="bedside-grid">
        {/* Left Column: Unlabelled Patient Visual + Observation Cues */}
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
              <span>Spot subtle posture &amp; facial clues before equipping tools.</span>
              <span className="meta-chip meta-chip--mono">
                {spottedCues.length}/{caseFile.sensory_media.bedside_cues.length} noted
              </span>
            </figcaption>
          </figure>

          <div className="cue-checklist">
            <p className="section-kicker">Log Visual Observations</p>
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
                    {active && <Check size={13} aria-hidden="true" />}
                    <span>{cue.label}</span>
                  </button>
                );
              })}
            </div>
            {spottedCues.length > 0 && (
              <ul className="soap-list" style={{ marginBlockStart: '0.55rem' }}>
                {caseFile.sensory_media.bedside_cues
                  .filter((c) => spottedCues.includes(c.id))
                  .map((c) => (
                    <li key={c.id} style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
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

        {/* Right Column: Blank Fresh-Intake Vitals Folio + Hotbar Callout */}
        <div>
          <div className="vitals-panel">
            <div className="vitals-header">
              <div>
                <p className="section-kicker" style={{ margin: 0 }}>
                  Live Chart Vitals · Fresh Intake
                </p>
                <p style={{ margin: '0.1rem 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {measuredCount === 0
                    ? 'Blank intake sheet — equip Thermometer or BP / Wt from the Bottom Dock.'
                    : `${measuredCount} of ${VITAL_SLOTS.length} vitals recorded on chart.`}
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

          <div className="dock-callout-hint">
            <span className="kbd-key" aria-hidden="true">
              1
            </span>
            <span>
              {uiStage === 1 ? (
                <>
                  Click any slot in the <strong>Bottom Hotbar</strong> below—or press keys{' '}
                  <strong>1–5</strong>—to perform bedside checks with micro-step placement.
                </>
              ) : (
                <>
                  Press keys <strong>1–6</strong> for your Pinned Quick Bar, or open{' '}
                  <strong>All Exams, Labs &amp; Rx</strong> in the Bottom Dock.
                </>
              )}
            </span>
          </div>

          {/* Open-Ended Wild Goose Checks tucked cleanly here */}
          <div className="wild-goose-box">
            <p className="section-kicker">Open-Ended Exam · Inspect Any Other System</p>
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
                style={{ flex: '1 1 170px' }}
                placeholder="Inspect any other area (1m)…"
                value={customExamInput}
                onChange={(e) => setCustomExamInput(e.target.value)}
              />
              <button type="submit" className="btn btn--sm">
                <Search size={13} aria-hidden="true" />
                <span>Inspect</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Recorded Physical Findings, Otoscope Close-Ups & Auscultation Audio */}
      <section className="findings-section" aria-labelledby="findings-heading">
        <p className="section-kicker">Bedside Findings Log</p>
        <h2 id="findings-heading" className="section-heading">
          Recorded Exams &amp; Sensory Clues
        </h2>

        {bedsideFindings.length === 0 ? (
          <div className="catalog-locked-card">
            No physical exams recorded yet. Equip a tool from your Bottom Hotbar to start populating Leo&apos;s fresh-intake chart.
          </div>
        ) : (
          bedsideFindings.map((finding) => (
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

              <p style={{ margin: '0.2rem 0 0', fontSize: '0.86rem', color: 'var(--ink)' }}>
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

                  <div style={{ marginBlockStart: '0.6rem' }}>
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
                          <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{zone.label}</div>
                          <p
                            style={{
                              margin: '0.2rem 0 0',
                              fontSize: '0.76rem',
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
                                <VolumeX size={13} aria-hidden="true" />
                              ) : (
                                <Volume2 size={13} aria-hidden="true" />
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
                                <VolumeX size={13} aria-hidden="true" />
                              ) : (
                                <Volume2 size={13} aria-hidden="true" />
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
    </div>
  );
};
