import { Career } from '../clinic/Career';
import { useState } from 'react';
import { CASE_SHORT_LABELS } from '../data/caseRegistry';
import { meanings, caseWords, familiarWords, independentSkills } from '../lib/learning';
import type { PlayerState } from '../types/rounds';

export function Journal({ player, id, toggle, back }: {
  player: PlayerState; id: string; toggle: (word: string) => void; back: () => void;
}) {
  const [study, setStudy] = useState('');
  const familiar = familiarWords(player);
  const independent = independentSkills(player);
  const visits = player.completed_cases;
  const latest = new Map<string, NonNullable<typeof visits[number]['practice']>[number]>();
  for (const visit of visits) for (const step of visit.practice ?? []) {
    if (!latest.has(step.id)) latest.set(step.id, step);
  }
  const words = new Set([id, ...visits.map(v => v.case_id)].flatMap(key => caseWords[key] ?? []));
  for (const word of [...Object.keys(player.term_mastery), ...familiar]) if (meanings[word]) words.add(word);
  const skills = [...latest.values()];
  return <aside className="room-workspace learning-journal" aria-label="Learning journal">
    <header><h2>Learning journal</h2><button className="btn" onClick={back}>Back to tablet</button></header>
    <Career player={player} id={id}/>
    <h3>Practiced independently</h3>
    <p>{skills.filter(s => independent.has(s.id)).map(s => s.skill).join(' · ') || 'Complete a skill twice without step-by-step help to see it here.'}</p>
    <h3>Worth revisiting</h3>
    <p>{skills.filter(s => !s.done || s.assisted).map(s => s.skill).join(' · ') || 'Assisted and missed steps appear here after a visit.'}</p>
    <h3>Science challenges</h3>
    <p>{player.learnedConcepts?.join(' · ') || 'Try comparing two lung sounds with the stethoscope.'}</p>
    <h3>My vocabulary</h3>
    <p>Open a word to check its meaning. Short explanations fade after two uses in chat or when you mark a word familiar.</p>
    {[...words].map(word => <div key={word}>
      <button className="btn btn--ghost" aria-expanded={study === word} onClick={() => setStudy(study === word ? '' : word)}>{word} {familiar.has(word) ? '✓' : ''}</button>
      {study === word && <p>{meanings[word]} <button className="btn btn--sm" onClick={() => toggle(word)}>{familiar.has(word) ? 'Show explanations again' : 'I know this word'}</button></p>}
    </div>)}
    <h3>Recent visits</h3>
    {!visits.length && <p>Your first review will appear when you finish a visit.</p>}
    {visits.map((v,i) => <details key={v.completed_at + i}>
      <summary>{CASE_SHORT_LABELS[v.case_id] ?? v.case_id} · {new Date(v.completed_at).toLocaleDateString()}</summary>
      <p>{v.diagnosis_matched ? 'Diagnosis matched' : 'Review diagnosis'} · {v.minutes_used} min</p>
      {v.decisions?.map(d => <p key={d}>{d}</p>)}
      {v.practice?.map(s => <div key={s.id}>{s.skill} · {!s.done ? 'Revisit' : s.assisted ? 'Guided' : 'Without a walkthrough'}</div>)}
    </details>)}
  </aside>;
}

const checks: Record<string, [string, string, string, string]> = {
  pcp_001_otitis: ['What does an otoscope let you see?', 'The eardrum', 'The inner ear nerves', 'The eardrum separates the ear canal from the middle ear.'],
  pcp_002_strep: ['Which clue directly tests for strep?', 'The swab result', 'The temperature', 'A fever alone cannot identify which infection caused it.'],
  pcp_003_asthma: ['What happens when muscle around an airway tightens?', 'The opening narrows', 'The opening widens', 'Less space for moving air helps explain the whistling sound.'],
  pcp_004_cellulitis: ['What does erythema describe?', 'Redness', 'Tenderness', 'You can see redness. Tenderness is something the patient feels.'],
  pcp_005_uti: ['Which part stores urine?', 'Bladder', 'Ureter', 'The ureters carry urine from the kidneys to the bladder.'],
  pcp_006_conjunctivitis: ['Where is the conjunctiva?', 'Over the white of the eye', 'Inside the pupil', 'This thin lining also covers the inside of the eyelids.'],
  pcp_007_pneumonia: ['What do the tiny air sacs in the lungs do?', 'Exchange gases', 'Pump blood', 'Oxygen moves from these sacs into the blood.'],
  pcp_008_knee: ['What helps the ends of bones glide in a joint?', 'Cartilage', 'A nerve', 'Cartilage forms a smooth surface at the ends of bones.'],
  pcp_009_wrist: ['Which structure carries signals through the wrist?', 'Median nerve', 'Cartilage', 'Pressure on a nerve can change what the fingers feel.'],
};

export function ConceptCheck({ id, learn }: { id: string; learn: (name: string) => void }) {
  const [answer, setAnswer] = useState('');
  const [reverse] = useState(() => Math.random() < .5);
  if (!checks[id]) return null;
  const [question, right, wrong, why] = checks[id];
  return <details className="concept-check">
    <summary>Try a science question</summary>
    <p>{question}</p>
    {(reverse ? [wrong,right] : [right,wrong]).map(option => <button key={option} className="btn btn--sm"
      disabled={answer === right} onClick={() => {
        setAnswer(option);
        if (option === right) learn(why);
      }}>{option}</button>)}
    {answer && <p role="status">{answer === right ? 'Yes. ' : 'Try again. '}{why}</p>}
  </details>;
}
