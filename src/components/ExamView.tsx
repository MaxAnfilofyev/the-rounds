import { useEffect, useState } from 'react';
import { areas, examInfo, loadExam } from '../lib/examViews';
import type { LightboxImagePayload } from './ImageLightbox';

interface Props {
  caseId: string;
  area: string;
  choose: (area: string) => void;
  zoom: (image: LightboxImagePayload) => void;
  palpated: boolean;
  onPalpate: () => void;
}

export function ExamView({ caseId, area, choose, zoom, palpated, onPalpate }: Props) {
  const { asset, description } = examInfo(caseId, area);
  const [src, setSrc] = useState(asset?.src ?? '');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const neck = asset && area === 'neck';
  const caption = neck && palpated ? asset.caption : description;
  useEffect(() => {
    let active = true;
    loadExam(caseId, area).then(url => { if (active) setSrc(url); },
      reason => { if (active) setError(reason.message || 'Image unavailable.'); });
    return () => { active = false; };
  }, [caseId, area, attempt]);

  return <section className="exam-view" aria-label="Focused inspection">
    <div className="exam-actions">
      {['throat', 'neck'].map(name => <button key={name} type="button"
        aria-pressed={area === name} className={'btn btn--sm' + (area === name ? ' btn--primary' : '')}
        onClick={() => choose(name)}>{name === 'throat' ? 'Tonsils & uvula' : 'Neck nodes'}</button>)}
      <select aria-label="Inspect another area" className="stage-select" value={area}
        onChange={e => choose(e.target.value)}>
        {areas.map(name => <option key={name} value={name}>Inspect {name}</option>)}
      </select>
    </div>
    {src ? <button type="button" className="clickable-media-btn" aria-label={'Zoom in on ' + area}
      onClick={() => zoom({ src, alt: description, title: asset?.title ?? 'Inspect ' + area, caption })}>
      <img className="exam-plate" src={src} alt={asset?.alt ?? description} />
      <span className="media-zoom-badge">Zoom</span>
    </button> : <div role="status">{error || 'Preparing illustration…'} {error &&
      <button type="button" className="btn btn--sm" onClick={() => {
        setError(''); setAttempt(n => n + 1);
      }}>Retry</button>}</div>}
    {!asset && src && <small>AI illustration · Use the case findings below for assessment.</small>}
    <p aria-live="polite">{caption}</p>
    {neck && !palpated && <button type="button" className="btn btn--primary"
      onClick={onPalpate}>Palpate below the jaw on both sides</button>}
  </section>;
}
