import { useState } from 'react';
import { ModalDialog } from './ModalDialog';
import { resolveCaseMediaUrl } from '../lib/mediaRegistry';

const rounds = [
  { speaker: 'Raj', line: 'I know the test is back. Maya is scared. Should we talk outside?',
    options: ['Ask Maya how much she wants to hear.', 'Explain everything to Raj without asking Maya.'],
    best: 0, skill: 'Include the patient', feedback: 'Give Maya a choice about how she takes part.' },
  { speaker: 'Maya', line: 'I want to know. Did the white spots tell you what I have?',
    options: ['The spots told us everything.', 'The spots were a clue. Your swab showed strep.'],
    best: 1, skill: 'Explain evidence', feedback: 'Separate the clue you saw from the result that confirmed it.' },
  { speaker: 'Raj', line: 'So we knew it was strep as soon as we saw her throat?',
    options: ['Yes. Let’s move on.', 'The test gave us the answer. What part should we go over again?'],
    best: 1, skill: 'Correct a misunderstanding', feedback: 'Correct the misunderstanding gently and invite questions.' },
  { speaker: 'Maya', line: 'I think I get it now.',
    options: ['How would you explain the test to a friend?', 'Great. We’re finished.'],
    best: 0, skill: 'Check understanding', feedback: 'Invite Maya to explain in her own words so you can hear what she understood.' },
];

export function FollowUp({ close }: { close: () => void }) {
  const [answers, setAnswers] = useState<number[]>([]);
  const [started, setStarted] = useState(false);
  const step = rounds[answers.length];
  return <ModalDialog open onClose={close} title="The call after the visit"
    subtitle="Optional practice after Case #2 · Sore throat" lightDismiss={false}>
    {!started ? <>
      <img className="briefing-photo" src={resolveCaseMediaUrl('/media/pcp-005-bedside-patient.jpg')} alt="Maya in the clinic" />
      <h3>Call Maya and her dad</h3>
      <p>The rapid test is back. Raj wants to talk privately, but Maya has questions too.</p>
      <p>Practice including the patient, explaining evidence in everyday language and checking understanding.</p>
      <button className="btn btn--primary" onClick={() => setStarted(true)}>Start call</button>
    </> : step ? <>
      <p className="section-kicker">Conversation {answers.length + 1} of {rounds.length}</p>
      <p>Chart · White patches on both tonsils · Rapid strep test positive</p>
      <h3>{step.speaker}</h3><p>{step.line}</p>
      <div className="exam-view">{step.options.map((option, i) =>
        <button key={option} style={{whiteSpace:'normal',height:'auto'}} className="btn"
          onClick={() => setAnswers([...answers, i])}>{option}</button>)}</div>
    </> : <>
      <h3>Call review · {answers.filter((a,i) => a === rounds[i].best).length} of 4 skills demonstrated</h3>
      {rounds.map((r,i) => <section key={r.skill}><strong>{r.skill} · {answers[i] === r.best ? 'Demonstrated' : 'Practice'}</strong>
        <p>You said “{r.options[answers[i]]}”</p><p>{r.feedback}</p></section>)}
      <button className="btn" onClick={() => setAnswers([])}>Try again</button>
      <button className="btn btn--primary" onClick={close}>Finish</button>
    </>}
  </ModalDialog>;
}
