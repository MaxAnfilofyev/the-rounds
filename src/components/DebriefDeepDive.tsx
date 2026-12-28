import React, { useId, useState } from 'react';
import { Atom, CheckCircle2, FlaskConical, MessageCircleQuestion, Sparkles } from 'lucide-react';
import type {
  CaseFile,
  ConceptDepth,
  GlossaryTerm,
  PlayerState,
} from '../types/rounds';
import type { ScaffoldingProfile } from '../lib/scaffolding';
import { GlossaryText } from './GlossaryText';
import { SocraticScienceTutor } from './SocraticScienceTutor';

interface DebriefDeepDiveProps {
  caseFile: CaseFile;
  playerState: PlayerState;
  scaffolding: ScaffoldingProfile;
  defaultOpen?: boolean;
  focusConceptId?: string | null;
  hideTutor?: boolean;
  onExploreConcepts: (conceptIds: string[], depth?: ConceptDepth) => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

export const DebriefDeepDive: React.FC<DebriefDeepDiveProps> = ({
  caseFile,
  playerState,
  scaffolding,
  defaultOpen = false,
  focusConceptId = null,
  hideTutor = false,
  onExploreConcepts,
  onSelectTerm,
}) => {
  const deepDive = caseFile.optional_deep_dive;
  const headingId = useId();
  const sliderId = useId();

  // Model 1: Physics — Hydrostatic Pressure & Head-Tilt
  const [headAngle, setHeadAngle] = useState<number>(10);
  const [tubeSwollen, setTubeSwollen] = useState<boolean>(true);
  const [physicsTouched, setPhysicsTouched] = useState<boolean>(false);

  // Model 2: Biology & Chemistry — Microbe & Delivery Route Probe
  const [microbe, setMicrobe] = useState<'bacteria' | 'virus'>('bacteria');
  const [delivery, setDelivery] = useState<'oral_amox' | 'topical_drops'>('oral_amox');
  const [bioTouched, setBioTouched] = useState<boolean>(false);

  if (!deepDive) return null;

  const physicsExplored =
    physicsTouched ||
    Boolean(playerState.concepts.hydrostatic_ear_pressure?.deep_dive_explored);
  const bioExplored =
    bioTouched ||
    Boolean(playerState.concepts.bacterial_vs_viral_cell?.deep_dive_explored);

  // Illustrative relative middle-ear hydrostatic pressure (cmH2O)
  const relativePressure = tubeSwollen
    ? Math.round(24 - (headAngle / 90) * 14)
    : Math.max(0, Math.round(2 - (headAngle / 90) * 2));

  // Eardrum outward bulge control point offset (px)
  const bulgePx = tubeSwollen ? Math.round(12 + (relativePressure / 24) * 32) : 2;
  const pressureColor =
    relativePressure >= 18
      ? '#a04f24'
      : relativePressure >= 10
        ? '#b86c36'
        : '#056854';

  const postureLabel =
    headAngle <= 15
      ? 'Flat on Pillow (Supine · 2 a.m.)'
      : headAngle <= 50
        ? 'Propped on Pillows (Semi-Upright)'
        : 'Sitting Upright in Clinic';

  const handleAngleChange = (nextAngle: number) => {
    setHeadAngle(nextAngle);
    if (!physicsTouched) {
      setPhysicsTouched(true);
      onExploreConcepts(['hydrostatic_ear_pressure', 'eustachian_drainage']);
    }
  };

  const handleToggleTube = (swollen: boolean) => {
    setTubeSwollen(swollen);
    if (!physicsTouched) {
      setPhysicsTouched(true);
      onExploreConcepts(['hydrostatic_ear_pressure', 'eustachian_drainage']);
    }
  };

  const handleBioChoice = (
    nextMicrobe: 'bacteria' | 'virus',
    nextDelivery: 'oral_amox' | 'topical_drops',
  ) => {
    setMicrobe(nextMicrobe);
    setDelivery(nextDelivery);
    if (!bioTouched) {
      setBioTouched(true);
      onExploreConcepts(['bacterial_vs_viral_cell', 'beta_lactam_pharmacology']);
    }
  };

  // Outcome evaluation for Bio/Chem micro-model
  const bioChemOutcome = (() => {
    if (delivery === 'topical_drops') {
      return {
        tone: 'ochre' as const,
        badge: 'Blocked at Intact Eardrum',
        summary:
          'Topical drops stay in the outer canal and cannot cross Leo’s intact tympanic membrane. Drops only reach the middle ear if the drum has perforated or ear tubes are present.',
      };
    }
    if (microbe === 'bacteria') {
      return {
        tone: 'jade' as const,
        badge: 'Target Match · Cell Wall Disrupted',
        summary:
          'Oral amoxicillin travels via bloodstream to the middle ear and blocks bacterial peptidoglycan cross-linking. Without a rigid cell wall, pressure ruptures the bacteria.',
      };
    }
    return {
      tone: 'ochre' as const,
      badge: 'No Target · Viruses Lack Cell Walls',
      summary:
        'Amoxicillin reaches the mucosa via blood, but viruses only carry a protein coat (capsid) and no peptidoglycan wall—so antibiotics cannot treat a plain viral cold.',
    };
  })();

  return (
    <section
      className="deep-dive-accordion"
      aria-labelledby={headingId}
      style={{ marginBlockStart: '1rem' }}
    >
      <div className="deep-dive-intro">
        <div>
          <p className="section-kicker" style={{ margin: 0, color: 'var(--jade)' }}>
            Optional Depth Layer · Physics, Biology &amp; Chemistry
          </p>
          <h3 id={headingId} className="section-heading" style={{ fontSize: '1.08rem', margin: '0.1rem 0 0' }}>
            {deepDive.title}
          </h3>
        </div>
        <span className="meta-chip meta-chip--jade">
          <Sparkles size={12} aria-hidden="true" />
          <span>
            {(physicsExplored ? 1 : 0) + (bioExplored ? 1 : 0)}/2 Labs Explored
          </span>
        </span>
      </div>
      <p style={{ margin: '0.25rem 0 0.7rem', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
        {deepDive.subtitle}
      </p>

      {/* Case-specific Physiology Overview for non-otitis cases */}
      {caseFile.case_id !== 'pcp_001_otitis' && caseFile.svg_debrief && (
        <details className="deep-dive-details" open={defaultOpen}>
          <summary className="deep-dive-summary">
            <span className="deep-dive-summary-label">
              <FlaskConical size={15} aria-hidden="true" style={{ color: 'var(--jade)', flexShrink: 0 }} />
              <span>{caseFile.svg_debrief.title}</span>
            </span>
            <span className="deep-dive-badge">Case Mechanism</span>
          </summary>
          <div className="deep-dive-body">
            <p style={{ margin: '0 0 0.65rem', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              <GlossaryText
                text={caseFile.svg_debrief.caption}
                terms={caseFile.glossary_terms}
                onSelectTerm={onSelectTerm}
              />
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.65rem' }}>
              <div className="box">
                <p className="section-kicker">{caseFile.svg_debrief.left_panel.subtitle}</p>
                <h4 style={{ margin: '0.15rem 0 0.4rem' }}>{caseFile.svg_debrief.left_panel.label}</h4>
                <ul className="soap-list">
                  {caseFile.svg_debrief.left_panel.nodes.map((node) => (
                    <li key={node}>{node}</li>
                  ))}
                </ul>
              </div>
              <div className="box box--jade">
                <p className="section-kicker" style={{ color: 'var(--jade)' }}>{caseFile.svg_debrief.right_panel.subtitle}</p>
                <h4 style={{ margin: '0.15rem 0 0.4rem' }}>{caseFile.svg_debrief.right_panel.label}</h4>
                <ul className="soap-list">
                  {caseFile.svg_debrief.right_panel.nodes.map((node) => (
                    <li key={node}>{node}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </details>
      )}

      {/* Lab 1: Physics Micro-Model (Case #1 Otitis Media only) */}
      {caseFile.case_id === 'pcp_001_otitis' && deepDive.physics_model && (
        <details className="deep-dive-details" open={defaultOpen}>
          <summary className="deep-dive-summary">
            <span className="deep-dive-summary-label">
              <Atom size={15} aria-hidden="true" style={{ color: 'var(--jade)', flexShrink: 0 }} />
              <span>{deepDive.physics_model.title}</span>
            </span>
            {physicsExplored && (
              <span className="deep-dive-badge">
                <CheckCircle2 size={12} aria-hidden="true" />
                <span>Added to Science Roots</span>
              </span>
            )}
          </summary>

          <div className="deep-dive-body">
            <p style={{ margin: '0 0 0.65rem', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              {deepDive.physics_model.prompt}
            </p>

            <div className="deep-dive-controls-row">
              <div className="deep-dive-slider-wrap">
                <div className="deep-dive-slider-header">
                  <label htmlFor={sliderId} className="deep-dive-label">
                    Head-Tilt Angle: <strong>{headAngle}°</strong>
                  </label>
                  <span className="deep-dive-posture-pill">{postureLabel}</span>
                </div>
                <input
                  id={sliderId}
                  type="range"
                  className="botanical-range"
                  min={0}
                  max={90}
                  step={5}
                  value={headAngle}
                  aria-valuetext={`${headAngle} degrees, ${postureLabel}, middle ear pressure plus ${relativePressure} centimeters of water`}
                  style={
                    {
                      '--attr-min': 0,
                      '--attr-max': 90,
                      '--control-value': headAngle,
                      '--slider-fill-color': pressureColor,
                    } as React.CSSProperties
                  }
                  onChange={(e) => handleAngleChange(Number(e.target.value))}
                />
                <div className="deep-dive-slider-ticks" aria-hidden="true">
                  <span>0° Flat (Supine)</span>
                  <span>45° Propped</span>
                  <span>90° Upright</span>
                </div>
              </div>

              <div className="deep-dive-toggle-group" role="group" aria-label="Eustachian tube state">
                <button
                  type="button"
                  className={`btn btn--sm ${tubeSwollen ? 'btn--ochre' : ''}`}
                  aria-pressed={tubeSwollen}
                  onClick={() => handleToggleTube(true)}
                >
                  Swollen Tube (Post-Cold)
                </button>
                <button
                  type="button"
                  className={`btn btn--sm ${!tubeSwollen ? 'btn--primary' : ''}`}
                  aria-pressed={!tubeSwollen}
                  onClick={() => handleToggleTube(false)}
                >
                  Healthy Open Tube
                </button>
              </div>
            </div>

            {/* Live Deterministic Botanical SVG Cross-Section */}
            <figure className="deep-dive-figure">
              <svg
                viewBox="0 0 640 232"
                role="img"
                aria-label={`Middle ear pressure schematic at ${headAngle} degrees head tilt with ${tubeSwollen ? 'swollen' : 'open'} Eustachian tube, pressure +${relativePressure} cmH2O`}
                style={{ width: '100%', height: 'auto', display: 'block' }}
              >
                <rect x="0" y="0" width="640" height="232" rx="10" fill="#fbfaf5" />
                <rect
                  x="8"
                  y="8"
                  width="624"
                  height="216"
                  rx="8"
                  fill="none"
                  stroke="#d5d1c3"
                  strokeWidth="1.2"
                />

                {/* Outer Ear Canal */}
                <path
                  d="M 28 74 L 188 74 L 188 156 L 28 156"
                  fill="#f3efe3"
                  stroke="#112f2b"
                  strokeWidth="2"
                />
                <text
                  x="104"
                  y="110"
                  textAnchor="middle"
                  fill="#405651"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  Outer Ear Canal
                </text>
                <text
                  x="104"
                  y="130"
                  textAnchor="middle"
                  fill="#627873"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Atmospheric air
                </text>

                {/* Middle Ear Cavity */}
                <path
                  d="M 188 52 C 230 38, 354 38, 374 84 L 374 156 C 340 182, 232 182, 188 162 Z"
                  fill={tubeSwollen ? '#f7e6d8' : '#e6f3ee'}
                  stroke="#112f2b"
                  strokeWidth="2"
                />

                {/* Trapped Effusion Fluid inside Middle Ear (tilts slightly with headAngle) */}
                {tubeSwollen && (
                  <path
                    d={`M 188 ${96 + Math.round((headAngle / 90) * 24)} Q 280 ${88 + Math.round((headAngle / 90) * 16)}, 373 ${114 + Math.round((headAngle / 90) * 12)} L 373 155 C 340 180, 232 180, 188 161 Z`}
                    fill="#d7874b"
                    fillOpacity="0.45"
                  />
                )}

                {/* Dynamic Bulging Tympanic Membrane (Eardrum) */}
                <path
                  d={`M 188 60 Q ${188 - bulgePx} 113, 188 162`}
                  fill="none"
                  stroke={pressureColor}
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                {/* Pressure Arrows pushing outward on drum */}
                {tubeSwollen && (
                  <g stroke="#a04f24" strokeWidth="2.2" fill="none">
                    <line x1="234" y1="98" x2={204 - Math.round(bulgePx * 0.4)} y2="98" />
                    <polyline points={`${211 - Math.round(bulgePx * 0.4)},93 ${203 - Math.round(bulgePx * 0.4)},98 ${211 - Math.round(bulgePx * 0.4)},103`} />
                    <line x1="238" y1="122" x2={200 - Math.round(bulgePx * 0.45)} y2="122" />
                    <polyline points={`${207 - Math.round(bulgePx * 0.45)},117 ${199 - Math.round(bulgePx * 0.45)},122 ${207 - Math.round(bulgePx * 0.45)},127`} />
                  </g>
                )}

                {/* Eustachian Tube (sloping toward throat, clear of telemetry card at x=498) */}
                <path
                  d={
                    tubeSwollen
                      ? 'M 373 116 L 472 152 L 466 165 L 373 136 Z'
                      : 'M 373 108 L 478 150 L 468 174 L 373 142 Z'
                  }
                  fill={tubeSwollen ? '#f0c7ad' : '#d5ece4'}
                  stroke="#112f2b"
                  strokeWidth="2"
                />
                {tubeSwollen ? (
                  <>
                    <ellipse cx="422" cy="140" rx="14" ry="7" fill="#a04f24" fillOpacity="0.85" />
                    <text
                      x="424"
                      y="188"
                      textAnchor="middle"
                      fill="#a04f24"
                      fontSize="12"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      <tspan x="424" dy="0">Swollen Tube</tspan>
                      <tspan x="424" dy="15">Blocked</tspan>
                    </text>
                  </>
                ) : (
                  <>
                    <line
                      x1="384"
                      y1="126"
                      x2="458"
                      y2="156"
                      stroke="#056854"
                      strokeWidth="2.5"
                      strokeDasharray="5 4"
                    />
                    <text
                      x="424"
                      y="190"
                      textAnchor="middle"
                      fill="#056854"
                      fontSize="12"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      <tspan x="424" dy="0">Open Tube</tspan>
                      <tspan x="424" dy="15">Equalizes Air</tspan>
                    </text>
                  </>
                )}

                {/* Middle Ear Label */}
                <text
                  x="278"
                  y="74"
                  textAnchor="middle"
                  fill="#112f2b"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  Middle Ear
                </text>
                <text
                  x="284"
                  y="150"
                  textAnchor="middle"
                  fill={tubeSwollen ? '#7a3512' : '#056854'}
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tubeSwollen ? 'Trapped Fluid' : 'Air-Filled'}
                </text>

                {/* Right-Side Live Telemetry Card */}
                <rect
                  x="498"
                  y="24"
                  width="120"
                  height="184"
                  rx="8"
                  fill="#ffffff"
                  stroke="#d5d1c3"
                  strokeWidth="1.2"
                />
                <text
                  x="558"
                  y="48"
                  textAnchor="middle"
                  fill="#627873"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  DRUM PRESSURE
                </text>
                <text
                  x="558"
                  y="84"
                  textAnchor="middle"
                  fill={pressureColor}
                  fontSize="26"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  +{relativePressure}
                </text>
                <text
                  x="558"
                  y="102"
                  textAnchor="middle"
                  fill="#627873"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  cmH₂O (rel)
                </text>
                <line x1="514" y1="118" x2="602" y2="118" stroke="#e4dfd2" strokeWidth="1" />
                <text
                  x="558"
                  y="142"
                  textAnchor="middle"
                  fill="#112f2b"
                  fontSize="12"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {relativePressure >= 18
                    ? 'Bulging & Tense'
                    : relativePressure >= 10
                      ? 'Moderate Bulge'
                      : 'Flat & Relaxed'}
                </text>
                <text
                  x="558"
                  y="164"
                  textAnchor="middle"
                  fill="#627873"
                  fontSize="11"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {relativePressure >= 18
                    ? 'Thumping pain'
                    : relativePressure >= 10
                      ? 'Dull fullness'
                      : 'Pain-free'}
                </text>
                <text
                  x="558"
                  y="192"
                  textAnchor="middle"
                  fill="#405651"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Tilt: {headAngle}°
                </text>
              </svg>
            </figure>

            <p className="deep-dive-takeaway">
              <GlossaryText
                text={deepDive.physics_model.takeaway}
                terms={caseFile.glossary_terms}
                onSelectTerm={onSelectTerm}
              />
            </p>
          </div>
        </details>
      )}

      {/* Lab 2: Biology & Chemistry Micro-Model (Case #1 Otitis Media only) */}
      {caseFile.case_id === 'pcp_001_otitis' && deepDive.bio_chem_model && (
        <details className="deep-dive-details" open={defaultOpen}>
          <summary className="deep-dive-summary">
            <span className="deep-dive-summary-label">
              <FlaskConical size={15} aria-hidden="true" style={{ color: 'var(--jade)', flexShrink: 0 }} />
              <span>{deepDive.bio_chem_model.title}</span>
            </span>
            {bioExplored && (
              <span className="deep-dive-badge">
                <CheckCircle2 size={12} aria-hidden="true" />
                <span>Added to Science Roots</span>
              </span>
            )}
          </summary>

          <div className="deep-dive-body">
            <p style={{ margin: '0 0 0.65rem', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              <GlossaryText
                text={deepDive.bio_chem_model.prompt}
                terms={caseFile.glossary_terms}
                onSelectTerm={onSelectTerm}
              />
            </p>

            <div className="deep-dive-probe-bar">
              <div className="deep-dive-probe-group">
                <span className="deep-dive-probe-caption">1. Microbe in Tissue</span>
                <div className="deep-dive-toggle-group" role="group" aria-label="Microbe type">
                  <button
                    type="button"
                    className={`btn btn--sm ${microbe === 'bacteria' ? 'btn--primary' : ''}`}
                    aria-pressed={microbe === 'bacteria'}
                    onClick={() => handleBioChoice('bacteria', delivery)}
                  >
                    Bacteria (Middle Ear)
                  </button>
                  <button
                    type="button"
                    className={`btn btn--sm ${microbe === 'virus' ? 'btn--ochre' : ''}`}
                    aria-pressed={microbe === 'virus'}
                    onClick={() => handleBioChoice('virus', delivery)}
                  >
                    Virus (Common Cold)
                  </button>
                </div>
              </div>

              <div className="deep-dive-probe-group">
                <span className="deep-dive-probe-caption">2. Medication Route</span>
                <div className="deep-dive-toggle-group" role="group" aria-label="Medication delivery route">
                  <button
                    type="button"
                    className={`btn btn--sm ${delivery === 'oral_amox' ? 'btn--primary' : ''}`}
                    aria-pressed={delivery === 'oral_amox'}
                    onClick={() => handleBioChoice(microbe, 'oral_amox')}
                  >
                    Oral Amoxicillin
                  </button>
                  <button
                    type="button"
                    className={`btn btn--sm ${delivery === 'topical_drops' ? 'btn--ochre' : ''}`}
                    aria-pressed={delivery === 'topical_drops'}
                    onClick={() => handleBioChoice(microbe, 'topical_drops')}
                  >
                    Topical Ear Drops
                  </button>
                </div>
              </div>
            </div>

            <figure className="deep-dive-figure">
              <svg
                viewBox="0 0 640 222"
                role="img"
                aria-label={`Comparison showing ${delivery === 'oral_amox' ? 'oral amoxicillin entering via bloodstream' : 'topical ear drops blocked at intact eardrum'} against ${microbe}`}
                style={{ width: '100%', height: 'auto', display: 'block' }}
              >
                <rect x="0" y="0" width="640" height="222" rx="10" fill="#fbfaf5" />
                <rect
                  x="8"
                  y="8"
                  width="624"
                  height="206"
                  rx="8"
                  fill="none"
                  stroke="#d5d1c3"
                  strokeWidth="1.2"
                />

                {/* Left Half: Delivery Barrier */}
                <text
                  x="164"
                  y="34"
                  textAnchor="middle"
                  fill="#112f2b"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="Newsreader, Georgia, serif"
                >
                  A · Reaching the Middle Ear
                </text>

                {/* Intact Eardrum Wall */}
                <line x1="168" y1="54" x2="168" y2="164" stroke="#112f2b" strokeWidth="5" strokeLinecap="round" />
                <text
                  x="168"
                  y="186"
                  textAnchor="middle"
                  fill="#405651"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  Intact Eardrum
                </text>

                {/* Outer Canal side vs Middle Ear side */}
                <text x="86" y="64" textAnchor="middle" fill="#627873" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
                  Outer Canal
                </text>
                <text x="244" y="64" textAnchor="middle" fill="#627873" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
                  Middle Ear Fluid
                </text>

                {delivery === 'topical_drops' ? (
                  <g>
                    <circle cx="88" cy="106" r="10" fill="#a04f24" fillOpacity="0.8" />
                    <circle cx="118" cy="120" r="10" fill="#a04f24" fillOpacity="0.8" />
                    <path d="M 132 114 L 156 114" stroke="#a04f24" strokeWidth="2.5" />
                    <line x1="154" y1="104" x2="162" y2="124" stroke="#a04f24" strokeWidth="3" />
                    <text
                      x="246"
                      y="114"
                      textAnchor="middle"
                      fill="#a04f24"
                      fontSize="13"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      0% Crosses Drum
                    </text>
                    <text
                      x="246"
                      y="134"
                      textAnchor="middle"
                      fill="#627873"
                      fontSize="11"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      Drops stay outside
                    </text>
                  </g>
                ) : (
                  <g>
                    {/* Mucosal blood vessel bypassing below drum */}
                    <path
                      d="M 48 150 C 120 150, 178 148, 232 126"
                      fill="none"
                      stroke="#056854"
                      strokeWidth="3.5"
                      strokeDasharray="6 4"
                    />
                    <circle cx="238" cy="116" r="8" fill="#056854" />
                    <circle cx="258" cy="100" r="8" fill="#056854" />
                    <circle cx="262" cy="128" r="7" fill="#056854" />
                    <text
                      x="100"
                      y="140"
                      textAnchor="middle"
                      fill="#056854"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      Bloodstream Route
                    </text>
                    <text
                      x="246"
                      y="156"
                      textAnchor="middle"
                      fill="#056854"
                      fontSize="12"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      Reaches Fluid Space
                    </text>
                  </g>
                )}

                {/* Center Divider */}
                <line x1="324" y1="24" x2="324" y2="198" stroke="#d5d1c3" strokeDasharray="4 4" />

                {/* Right Half: Molecular Target */}
                <text
                  x="478"
                  y="34"
                  textAnchor="middle"
                  fill="#112f2b"
                  fontSize="14"
                  fontWeight="700"
                  fontFamily="Newsreader, Georgia, serif"
                >
                  B · Molecular Target Zoom
                </text>

                {microbe === 'bacteria' ? (
                  <g>
                    {/* Wide Bacterial capsule + peptidoglycan wall with generous text padding */}
                    <rect
                      x="386"
                      y="60"
                      width="184"
                      height="84"
                      rx="42"
                      fill={delivery === 'oral_amox' ? '#e8f4ef' : '#f7ece2'}
                      stroke={delivery === 'oral_amox' ? '#056854' : '#a04f24'}
                      strokeWidth="4.5"
                      strokeDasharray={delivery === 'oral_amox' ? '12 7' : undefined}
                    />
                    <text
                      x="478"
                      y="98"
                      textAnchor="middle"
                      fill="#112f2b"
                      fontSize="13"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      Bacterial Cell
                    </text>
                    <text
                      x="478"
                      y="118"
                      textAnchor="middle"
                      fill={delivery === 'oral_amox' ? '#056854' : '#7a3512'}
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {delivery === 'oral_amox' ? 'Wall Ruptured ✓' : 'Wall Intact'}
                    </text>
                    <text
                      x="478"
                      y="170"
                      textAnchor="middle"
                      fill="#405651"
                      fontSize="12"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      <tspan x="478" dy="0">
                        {delivery === 'oral_amox'
                          ? 'Beta-lactam blocks peptidoglycan wall'
                          : 'Peptidoglycan wall stays untouched'}
                      </tspan>
                      <tspan x="478" dy="16" fill="#627873" fontSize="11">
                        {delivery === 'oral_amox'
                          ? 'Cell bursts under osmotic pressure'
                          : 'Drops never cross intact eardrum'}
                      </tspan>
                    </text>
                  </g>
                ) : (
                  <g>
                    {/* Generous Hexagonal Viral Capsid */}
                    <polygon
                      points="478,56 534,80 534,126 478,150 422,126 422,80"
                      fill="#f5ede4"
                      stroke="#a04f24"
                      strokeWidth="3"
                    />
                    <text
                      x="478"
                      y="99"
                      textAnchor="middle"
                      fill="#112f2b"
                      fontSize="13"
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      Virus
                    </text>
                    <text
                      x="478"
                      y="118"
                      textAnchor="middle"
                      fill="#a04f24"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      Capsid Only
                    </text>
                    <text
                      x="478"
                      y="172"
                      textAnchor="middle"
                      fill="#a04f24"
                      fontSize="12"
                      fontWeight="600"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      <tspan x="478" dy="0">Protein coat only — no cell wall</tspan>
                      <tspan x="478" dy="16" fill="#627873" fontSize="11" fontWeight="400">
                        Antibiotics have no target to bind
                      </tspan>
                    </text>
                  </g>
                )}
              </svg>
            </figure>

            <div
              className={`deep-dive-verdict ${
                bioChemOutcome.tone === 'jade'
                  ? 'deep-dive-verdict--jade'
                  : 'deep-dive-verdict--ochre'
              }`}
            >
              <strong>{bioChemOutcome.badge}:</strong>{' '}
              <GlossaryText
                text={bioChemOutcome.summary}
                terms={caseFile.glossary_terms}
                onSelectTerm={onSelectTerm}
              />
            </div>
          </div>
        </details>
      )}

      {/* Lab 3: Socratic Science Tutor (Dr. Noor Al-Mansoor, PhD) */}
      {!hideTutor && (
        <details
          className="deep-dive-details"
          open={defaultOpen || Boolean(focusConceptId)}
        >
          <summary className="deep-dive-summary">
            <span className="deep-dive-summary-label">
              <MessageCircleQuestion
                size={15}
                aria-hidden="true"
                style={{ color: 'var(--jade)', flexShrink: 0 }}
              />
              <span>Dig Deeper · Socratic Science Tutor (Dr. Noor)</span>
            </span>
            <span className="deep-dive-badge">No Time Cost</span>
          </summary>

          <div className="deep-dive-body">
            <SocraticScienceTutor
              key={caseFile.case_id}
              terms={caseFile.glossary_terms}
              scaffolding={scaffolding}
              focusConceptId={focusConceptId}
              caseContext={`${caseFile.title}: ${caseFile.patient.age}-year-old${caseFile.patient.sex_gender ? ` ${caseFile.patient.sex_gender}` : ''}, chief complaint "${caseFile.patient.chief_complaint}". Diagnosis: ${typeof caseFile.soap_ground_truth.diagnosis === 'string' ? caseFile.soap_ground_truth.diagnosis : ((caseFile.soap_ground_truth.diagnosis as unknown as { primary_label?: string })?.primary_label ?? '')}. Temp: ${caseFile.patient.vitals.temp ?? caseFile.patient.vitals.Temp ?? 'n/a'}.`}
              onSelectTerm={onSelectTerm}
              onRecordScienceConcepts={(conceptIds, depth) =>
                onExploreConcepts(conceptIds, depth)
              }
            />
          </div>
        </details>
      )}
    </section>
  );
};
