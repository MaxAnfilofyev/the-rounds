import React from 'react';
import { Lock, Pin, PinOff, Sparkles } from 'lucide-react';
import type { CaseFile, PlayerState, ToolMasteryGate } from '../types/rounds';

interface OrderSetsTabProps {
  caseFile: CaseFile;
  playerState: PlayerState;
  onTogglePinTool: (toolId: string) => void;
  onSelectTool: (gate: ToolMasteryGate) => void;
  onJumpToSoapPlan: () => void;
}

const STAGE_2_CATALOG_LABELS: Record<string, { label: string; category: string }> = {
  rapid_strep: { label: 'Rapid Strep Antigen Swab', category: 'Point-of-Care' },
  urine_dipstick: { label: 'Urinalysis Dipstick', category: 'Point-of-Care' },
  cbc_bmp: { label: 'CBC & Basic Metabolic Panel', category: 'Labs' },
  chest_xray: { label: 'Chest X-Ray (PA & Lateral)', category: 'Imaging' },
  tympanometry: { label: 'Pneumatic Tympanometry', category: 'Specialty Exam' },
};

export const OrderSetsTab: React.FC<OrderSetsTabProps> = ({
  caseFile,
  playerState,
  onTogglePinTool,
  onSelectTool,
  onJumpToSoapPlan,
}) => {
  return (
    <div style={{ display: 'grid', gap: '1.15rem' }}>
      <div>
        <p className="section-kicker">Stage 1 · Solo Hands-On &amp; Quick Bar</p>
        <h2 className="section-heading">Pinned Quick Bar &amp; Starter Tray</h2>
        <p className="section-lead">
          In Stage 1 Primary Care you work solo without a Medical Assistant. Pin your go-to tools here—once you reach Stage 2 Urgent Care, the full unfiltered catalog opens so your Pinned Quick Bar keeps you fast.
        </p>

        <div className="tool-list">
          {caseFile.tool_mastery_gates.map((gate) => {
            const pinned = playerState.pinned_quick_tools.includes(gate.tool_id);
            const skill = playerState.skills[gate.tool_id];
            const delegationReady = Boolean(skill?.delegation_unlocked);

            return (
              <div key={gate.tool_id} className="tool-row">
                <div className="tool-meta">
                  <div className="tool-title-line">
                    <span className="tool-name">{gate.label}</span>
                    <span
                      className={`skill-level-pill ${
                        delegationReady ? 'skill-level-pill--mastered' : ''
                      }`}
                    >
                      {delegationReady
                        ? 'Delegation Unlocked'
                        : `Level ${skill?.effective_level ?? 1} · Solo`}
                    </span>
                  </div>
                  <span className="tool-sub">
                    Placement: {gate.placement_micro_step}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn--sm ${pinned ? 'btn--primary' : ''}`}
                    onClick={() => onTogglePinTool(gate.tool_id)}
                    aria-pressed={pinned}
                  >
                    {pinned ? (
                      <PinOff size={13} aria-hidden="true" />
                    ) : (
                      <Pin size={13} aria-hidden="true" />
                    )}
                    <span>{pinned ? 'Pinned' : 'Pin to Quick Bar'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() => onSelectTool(gate)}
                  >
                    Run Check
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Formulary Reference */}
      <div>
        <p className="section-kicker">Stage 1 Formulary Reference</p>
        <h3 className="section-heading" style={{ fontSize: '1.08rem' }}>
          Available Primary Care Interventions
        </h3>
        <div className="tool-list">
          {caseFile.rx_options.map((rx) => (
            <div key={rx.id} className="tool-row">
              <div className="tool-meta">
                <span className="tool-name">{rx.name}</span>
                <span className="tool-sub">{rx.detail}</span>
              </div>
              <span className="skill-level-pill">{rx.category.replace('_', ' ')}</span>
            </div>
          ))}
        </div>
        <div style={{ marginBlockStart: '0.75rem' }}>
          <button type="button" className="btn btn--primary btn--sm" onClick={onJumpToSoapPlan}>
            <Sparkles size={14} aria-hidden="true" />
            <span>Select Treatments in SOAP Note (P)</span>
          </button>
        </div>
      </div>

      {/* Stage 2+ Full Catalog & CPOE Order Set Preview */}
      <div className="catalog-locked-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, color: 'var(--ink)' }}>
          <Lock size={15} aria-hidden="true" />
          <span>Full Unfiltered Catalog &amp; MA Delegation — Unlocks in Stage 2 (Urgent Care)</span>
        </div>
        <p style={{ margin: '0.35rem 0 0.65rem', fontSize: '0.83rem' }}>
          As you master core tools to Level 3 across cases, you will unlock CPOE Order Sets and Medical Assistant delegation while choosing from an unfiltered catalog:
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          {caseFile.catalog_available.map((itemId) => {
            const meta = STAGE_2_CATALOG_LABELS[itemId] ?? {
              label: itemId,
              category: 'Catalog',
            };
            return (
              <span key={itemId} className="meta-chip">
                <span>{meta.label}</span>
                <span style={{ color: 'var(--ink-subtle)', fontSize: '0.72rem' }}>
                  · {meta.category}
                </span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};
