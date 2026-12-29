import type { CaseFile } from '../types/rounds';

// Scripted teaching outcomes. Elapsed time is relative to administration,
// independent of the learner's action budget.
export function careFor(file: CaseFile) {
  if (!file.care || 'deferred' in file.care) return;
  const c = file.care;
  // Preserve saved Room 4 visits.
  const given = 'care:' + (c.effect === 'inhaler' ? 'albuterol' : c.effect);
  return {...c, given, checked: given + ':' + c.minutes};
}

type Event = {toolId:string; measuredAtMin:number};
export function patientState(base: CaseFile, events: readonly Event[], minutes:number) {
  const care = careFor(base);
  if (!care) return base;
  const given=events.find(e=>e.toolId===care.given);
  const done=given && events.some(e=>e.toolId===care.checked);
  if(care.effect!=='inhaler'){
    if(!done) return base;
    const file=structuredClone(base);
    if(care.pain!==undefined) file.patient.pain_level=care.pain;
    return file;
  }
  // Illustrative milestones on the visit clock, never wall-clock time.
  const delayed=(given?.measuredAtMin??minutes)>=6 || events.some(e=>e.toolId==='care:restOnly');
  const elapsed=given?minutes-given.measuredAtMin:0;
  const early=given && (elapsed>=3 || events.some(e=>e.toolId==='care:early'));
  if(!done && !early && !delayed)return base;
  const [rr,hr,o2]=done?[20,104,97]:early?(delayed?[26,114,94]:[24,110,95]):[32,122,92];
  const file=structuredClone(base);
  const v=file.patient.vitals;
  Object.assign(v,{rr:rr+' /min',hr:hr+' bpm',spo2:o2+'% RA'});
  const {lungs,heart}=file.sensory_media.auscultation_audio;
  lungs.file=done?'synth:wheeze_soft':'synth:wheeze';
  lungs.patient_description=done?'Air moves well on both sides. Faint wheezing when breathing out.':
    early?'Air entry is improving. Wheezing persists on both sides.':'Rapid breathing with wheezing on both sides and increased effort.';
  heart.file='synth:heart_'+hr+'bpm';
  heart.patient_description='Regular heartbeat at '+hr+' bpm.';
  for(const gate of file.tool_mastery_gates){
    const line=gate.tool_id==='stethoscope'?lungs.patient_description+' '+heart.patient_description:
      gate.tool_id==='vitals_bp'?'BP '+v.bp+' · HR '+v.hr+' · RR '+v.rr+' · SpO₂ '+v.spo2:
      gate.tool_id==='inspection_general'?(rr>28?'Working harder to breathe. Speech is interrupted.':'Breathing more slowly with less effort.'):'';
    if(line)gate.finding_summary=gate.finding_detail=line;
  }
  return file;
}
