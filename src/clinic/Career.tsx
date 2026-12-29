import { masteredVisit } from '../lib/playerState';
import type {PlayerState} from '../types/rounds';
import {CASE_REGISTRY,CASE_SHORT_LABELS, PLAYABLE_CASE_IDS} from '../data/caseRegistry';

const levels=['Medical student','Clinical trainee','Resident','Attending'];
const thresholds=[0,2,4,7];
export function career(player:PlayerState){
  const visits=player.completed_cases;
  const won=new Set(visits.filter(masteredVisit).map(v=>v.case_id));
  const rank=thresholds.filter(n=>won.size>=n).length-1;
  const open=PLAYABLE_CASE_IDS.slice(0,[2,5,7,PLAYABLE_CASE_IDS.length][rank]);
  return {won,rank,open};
}
export function Career({player,start,id}:{player:PlayerState;start?:(id:string)=>void;id?:string}){
  const {won,rank,open}=career(player);
  const last=player.completed_cases[0];
  const previous=player.completed_cases.find(v=>v.case_id===id);
  const missed=last?.practice?.find(s=>!s.done || s.assisted);
  const skills=new Set(player.completed_cases.flatMap(v=>v.practice?.filter(step=>step.done&&!step.assisted).map(step=>step.skill)??[]));
  const revisit=previous?.practice?.find(step=>!step.done || step.assisted);
  const next=thresholds[rank+1];
  const coach=!last?'Start with ear pain. I’ll guide you through the exam.':
    last.missed_checks.length?'Next time, check '+(CASE_REGISTRY[last.case_id]?.tool_mastery_gates.find(g=>g.tool_id===last.missed_checks[0])?.label||'the missing exam findings')+' before deciding.':
    !last.diagnosis_matched?'Compare your leading idea with the strongest finding before deciding.':
    !last.planMatched?'Review your care choices against the reference plan.':
    missed?'Try this independently next time — '+missed.skill:
    'You connected the findings to a plan. Try another patient with less help.';
  return <details open={!start} style={{padding:10,background:'#edf6f2',color:'#163f39',borderRadius:12,marginBlock:8}}>
    <summary style={{cursor:'pointer'}}><b>{levels[rank]}</b> · {won.size} cases mastered {next && '· '+(next-won.size)+' to '+levels[rank+1]}</summary>
    <p>Dr. Chen · {coach}</p>
    <p>{levels.map((name,i)=>i<=rank?'✓ '+name:name+' ('+thresholds[i]+')').join(' → ')}</p>
    {skills.size>0 && <p>Independent skills · {[...skills].join(' · ')}</p>}
    <p>Master a case in 3D with a correct diagnosis, appropriate care, all essential checks and one independent skill. Each patient counts once.</p>
    {previous && start && <p>Return visit · {revisit?'Try again without a prompt — '+revisit.skill:'Check what has changed before making your decision.'}</p>}
    {previous && <p>Last visit · {previous.decisions?.join(' · ') || 'Review your previous findings'}.</p>}
    {start && <div style={{display:'flex',flexWrap:'wrap',gap:6}}>{PLAYABLE_CASE_IDS.map((key,i)=>
      <button type="button" className="btn" key={key} disabled={!open.includes(key)} onClick={()=>start(key)}>
        {won.has(key)?'✓ ':''}{CASE_SHORT_LABELS[key]||CASE_REGISTRY[key].title}
        {!open.includes(key)?' · '+levels[i<5?1:i<7?2:3]:player.completed_cases.some(v=>v.case_id===key)?' · Return visit':''}
      </button>)}</div>}
    <small>Free practice keeps every room available.</small>
  </details>
}
