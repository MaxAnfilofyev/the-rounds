import throatPlate from '../assets/media/maya-throat.svg';
import neckPlate from '../assets/media/maya-neck.svg';
import feetPlate from '../assets/media/maya-feet.svg';
import { useEffect, useState } from 'react';
import { areas, examInfo, loadExam } from '../lib/examViews';
import type { LightboxImagePayload } from './ImageLightbox';

const illustrations: Partial<Record<string, string>> = {
  throat: throatPlate,
  neck: neckPlate,
  feet: feetPlate,
};

const reviewed: Record<string, { src: string; finding: string; reviewer: string; date: string }> = {};
interface Props {
  caseId: string;
  area: string;
  choose: (area: string) => void;
  zoom: (image: LightboxImagePayload) => void;
  palpated: boolean;
  onPalpate: () => void;
}

export function ExamView({ caseId, area, choose, zoom, palpated, onPalpate }: Props) {
  const { asset } = area ? examInfo(caseId, area) : { asset: undefined };
  const description = area ? examInfo(caseId, area).description : '';
  const entry = reviewed[caseId + '/' + area];
  const approved = entry?.finding === description && entry.reviewer && entry.date ? entry : undefined;
  const ears: Record<string, string> = {
    'left eardrum': '/media/pcp-001-otoscope-left.jpg',
    'right eardrum': '/media/pcp-001-otoscope-right.jpg',
  };
  const plate =
    approved?.src ??
    (caseId === 'pcp_002_strep'
      ? illustrations[area]
      : caseId === 'pcp_001_otitis'
        ? ears[area]
        : undefined);
  const [src, setSrc] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const neck = Boolean(asset && area === 'neck');
  const safeTitle = area ? (asset?.title ?? `Inspect ${area}`) : 'Focused Visual Exam';
  const safeCaption =
    neck && palpated
      ? asset!.caption
      : 'Observe the image closely and record your findings in Case Notes. Ask Dr. Chen if you want help with diagnosis or treatment.';

  useEffect(() => {
    if (!area) {
      setSrc('');
      setError('');
      return;
    }
    if (plate) {
      setSrc(plate);
      setError('');
      return;
    }
    let active = true;
    setSrc(plate || '');
    setError('');
    loadExam(caseId, area).then(
      (url) => {
        if (active) setSrc(url);
      },
      (reason) => {
        if (active && !plate) setError(reason.message || 'Clinical photo unavailable.');
      },
    );
    return () => {
      active = false;
    };
  }, [caseId, area, attempt, plate]);

  return (
    <section className="exam-view" aria-label="Focused inspection">
      <div className="exam-actions">
        <select
          aria-label="Choose a body area to inspect"
          className="stage-select"
          value={area}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">Select a body area to inspect…</option>
          {areas.map((name) => (
            <option key={name} value={name}>
              Inspect {name}
            </option>
          ))}
        </select>
      </div>
      {!area ? (
        <div role="status" style={{ padding: '1rem 0.25rem', color: 'var(--ink-muted)' }}>
          Choose a body area above to capture a focused clinical photo. No image is generated until you
          select an area.
        </div>
      ) : src ? (
        <button
          type="button"
          className="clickable-media-btn"
          aria-label={'Zoom in on ' + area}
          onClick={() => zoom({ src, alt: safeTitle, title: safeTitle, caption: safeCaption })}
        >
          <img className="exam-plate" src={src} alt={safeTitle} />
          <span className="media-zoom-badge">Zoom</span>
        </button>
      ) : (
        <div role="status">
          {error || 'Loading clinical photo…'}{' '}
          {error && (
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => {
                setError('');
                setAttempt((n) => n + 1);
              }}
            >
              Retry
            </button>
          )}
        </div>
      )}
      {area && src && src === plate && (
        <small>
          {approved
            ? 'Reviewed by ' + approved.reviewer + ' · ' + approved.date
            : 'Case illustration · Select to zoom.'}
        </small>
      )}
      {area && src && src !== plate && (
        <small>
          AI-generated illustration · Not clinically reviewed. Check against the case findings.
        </small>
      )}
      {area && !plate && (src || error) && (
        <details>
          <summary>Compare with case findings</summary>
          <p>{description}</p>
        </details>
      )}
      {area && <p aria-live="polite">{safeCaption}</p>}
      {neck && !palpated && (
        <button type="button" className="btn btn--primary" onClick={onPalpate}>
          Palpate below the jaw on both sides
        </button>
      )}
    </section>
  );
}
