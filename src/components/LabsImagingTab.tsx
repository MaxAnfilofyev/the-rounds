import React from 'react';
import { Backpack, FlaskConical } from 'lucide-react';
import type { CaseFile, ChartFinding, GlossaryTerm } from '../types/rounds';
import { UNIFIED_CATALOG } from '../data/catalogItems';
import { GlossaryText } from './GlossaryText';

interface LabsImagingTabProps {
  caseFile: CaseFile;
  findings: ChartFinding[];
  onOpenCatalogChest: () => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

export const LabsImagingTab: React.FC<LabsImagingTabProps> = ({
  caseFile,
  findings,
  onOpenCatalogChest,
  onSelectTerm,
}) => {
  const labImagingIds = new Set(
    UNIFIED_CATALOG.filter(
      (i) => i.category === 'labs' || i.category === 'imaging',
    ).map((i) => i.id),
  );

  const labFindings = findings.filter((f) => labImagingIds.has(f.toolId));

  return (
    <div>
      <p className="section-kicker">Stage 2+ · Ordered Diagnostics</p>
      <h2 className="section-heading">Labs, Point-of-Care &amp; Imaging</h2>
      <p className="section-lead">
        Unfiltered diagnostics ordered from your Bottom Dock&apos;s <strong>All Exams, Labs &amp; Rx</strong> chest or <strong>CPOE Order Sets</strong> appear here—practice selecting only tests that actually shift your differential.
      </p>

      {labFindings.length === 0 ? (
        <div className="catalog-locked-card" style={{ display: 'grid', gap: '0.6rem', justifyItems: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--ink)', fontWeight: 600 }}>
            <FlaskConical size={16} aria-hidden="true" />
            <span>No labs or imaging ordered yet for Leo Alvarez.</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.84rem' }}>
            In uncomplicated primary care otitis media, bedside otoscopy is often sufficient—open the Catalog Chest only if a specific diagnostic tie-breaker is needed.
          </p>
          <button type="button" className="btn btn--sm btn--primary" onClick={onOpenCatalogChest}>
            <Backpack size={14} aria-hidden="true" />
            <span>Open All Exams, Labs &amp; Rx</span>
          </button>
        </div>
      ) : (
        labFindings.map((f) => (
          <article
            key={`${f.toolId}-${f.measuredAtMin}`}
            className={`finding-card ${
              f.status === 'abnormal'
                ? 'finding-card--abnormal'
                : f.status === 'normal'
                  ? 'finding-card--normal'
                  : ''
            }`}
          >
            <div className="finding-header">
              <h3 className="finding-title">{f.label}</h3>
              <span
                className={`finding-status ${
                  f.status === 'abnormal'
                    ? 'finding-status--abnormal'
                    : 'finding-status--normal'
                }`}
              >
                {f.status === 'abnormal' ? 'Abnormal' : f.status === 'info' ? 'Result' : 'Normal'} ·{' '}
                {f.measuredAtMin}m
              </span>
            </div>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.87rem' }}>
              <GlossaryText
                text={f.detail}
                terms={caseFile.glossary_terms}
                onSelectTerm={onSelectTerm}
              />
            </p>
          </article>
        ))
      )}
    </div>
  );
};
