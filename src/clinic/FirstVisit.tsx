import type { KneeCare } from './shin';
import { VisitToolbar } from './VisitToolbar';
import { useState } from 'react';
import { Bandage, Check, Droplets, Eye, Hand, MessageCircle, Tablet, X } from 'lucide-react';

const story = [
  ['Jo · Evelyn’s daughter', 'Mom scraped her knee. There was blood on her skirt. Is she going to be okay?', 'Talk', MessageCircle],
  ['You', 'I can see why you’re worried. Evelyn, what happened?', 'Ask Evelyn', MessageCircle],
  ['Evelyn', 'I brushed my right knee against a bench. I didn’t fall. It stings a bit, but I can walk just fine.', 'May I take a look?', MessageCircle],
  ['Evelyn', 'Of course. It’s just below my right knee.', 'Views', Eye],
  ['Choose a view', 'Move closer to Evelyn’s knees. You can also drag to look around and pinch or scroll to zoom.', 'Legs', Eye],
  ['Right knee', 'You’re close enough now. Take a look at the scrape.', 'Examine', Hand],
  ['Right knee', 'It’s a small, shallow scrape. The bleeding has stopped. Let’s clean it.', 'Tools', Hand],
  ['Clean hands first', 'Wash your hands before touching the scrape.', 'Wash hands', Hand],
  ['Clean the scrape', 'Rinse with clean running water, then gently pat dry with clean gauze.', 'Rinse and pat dry', Droplets],
  ['Protect the scrape', 'It’s clean and dry. Cover it with a sterile bandage.', 'Apply bandage', Bandage],
  ['Evelyn', 'That feels better. Jo, you can stop holding your breath now!', 'Talk', MessageCircle],
  ['You', 'It’s a small scrape. I expect it to heal well. Keep the bandage clean and dry. Change it if it gets wet or dirty.', 'Share when to get help', MessageCircle],
  ['You', 'Get medical advice if redness spreads, pain or swelling gets worse, pus appears, or you feel feverish.', 'Check in with Jo', MessageCircle],
  ['Jo · Evelyn’s daughter', 'Thank you. I know what to watch for now.', 'Tablet', Tablet],
  ['Visit complete', 'You listened to Evelyn, checked her knee, cleaned and covered the scrape, and helped Jo know what to do at home.', 'Finish visit', Check],
] as const;

export function FirstVisit({ ready, view, speak, exit, care }: {
  care: (stage: KneeCare) => void;
  ready: boolean;
  view: (name: string) => void;
  speak: (line: string) => void;
  exit: (complete: boolean) => void;
}) {
  const [step, setStep] = useState(0);
  const [title, line, action, Icon] = story[step];
  const toolbar = ['Talk', 'Examine', 'Tools', 'Views', 'Tablet'].includes(action);
  const done = step === story.length - 1;
  function advance() {
    if (done) return exit(true);
    if (step === 0 || step === 10) view('Face');
    if (step === 8) care('clean');
    if (step === 9) care('covered');
    if (step === 4) view('Legs');
    if (step === 13) view('Room');
    const next = story[step + 1];
    speak(next[0] === 'Evelyn' ? next[1] : '');
    setStep(step + 1);
  }
  return (
    <>
      <div className="clinic-head">
        <button onClick={() => exit(false)}><X size={16} />Back to cases</button>
      </div>
      {ready ? (
        <>
        <section className="first-visit"  aria-label="Guided visit">
          <progress max={story.length} value={step + 1} aria-label="Visit progress" />
          <div aria-live="polite">
            {step >= 5 && <span className="visually-hidden" role="status"
              aria-label={step >= 10 ? 'Bandage covering the scrape' : step === 9 ? 'Clean scrape' : 'Small surface scrape'} />}
            <strong>{title}</strong>
            <p>{line}</p>
          </div>
          {toolbar ? <span>Choose <b>{action}</b> below.</span> :
            <button onClick={advance}><Icon size={18} />{action}</button>}
        </section>
        <div className="clinic-controls">
          <VisitToolbar ready guide={action} select={advance} />
        </div>
        </>
      ) : <div className="clinic-load">Preparing Evelyn’s room…</div>}
    </>
  );
}
