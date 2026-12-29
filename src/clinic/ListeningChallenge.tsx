import { useState } from 'react';
import type { Listening } from './bedside';

export function ListeningChallenge({ sample, play, learned }: {
  sample: Listening; play: (mode: 'normal' | 'patient') => void; learned: (name: string) => void;
}) {
  const [first] = useState(() => Math.random() < .5);
  const [started, setStarted] = useState(false);
  const [heard, setHeard] = useState<string[]>([]);
  const [answer, setAnswer] = useState('');
  const sounds = first ? ['normal','patient'] as const : ['patient','normal'] as const;
  const correct = answer === 'normal';
  const clue = sample.patient.includes('wheez') ? 'a musical whistle as she breathes out' : 'little pops as she breathes in';
  return <details className="sound-challenge" onToggle={event => {
    if (event.currentTarget.open && sample.playing) play(sample.playing);
  }}>
    <summary>Try a listening challenge</summary>
    <p>Which breath sounds normal? Listen to both samples.</p>
    <div>{sounds.map((mode,i) => <button key={mode} onClick={() => {
      if (sample.playing === mode) { play(mode); return; }
      setStarted(true);
      play(mode);
      setHeard(h => [...new Set([...h,mode])]);
    }}>{started && sample.playing === mode ? 'Stop' : 'Play'} {i ? 'B' : 'A'}</button>)}</div>
    {heard.length === 2 && !correct && <div>{sounds.map((mode,i) => <button key={mode} onClick={() => {
      setAnswer(mode);
      if (mode === 'normal') learned('Distinguished a normal breath from ' + clue);
    }}>Choose {i ? 'B' : 'A'}</button>)}</div>}
    {answer && <p role="status">{correct ? 'Yes. Normal breathing is a soft rush of air.' : 'Try again. Listen for a softer rush of air.'} The other sound has {clue}.</p>}
  </details>;
}
