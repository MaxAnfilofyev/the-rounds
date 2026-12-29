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

export function patientState(base: CaseFile, events: readonly {toolId:string}[]) {
  const care = careFor(base);
  if (!care || ![care.given,care.checked].every(id=>events.some(e=>e.toolId===id))) return base;
  const file = structuredClone(base);
  if (care.pain !== undefined) file.patient.pain_level = care.pain;
  if (care.effect !== 'inhaler') return file;
  Object.assign(file.patient.vitals, {rr:'20 /min', hr:'104 bpm', spo2:'97% RA'});
  const {lungs,heart} = file.sensory_media.auscultation_audio;
  lungs.file = 'synth:wheeze_soft';
  lungs.patient_description = 'Air moves well on both sides. Faint wheezing when breathing out.';
  heart.file = 'synth:heart_104bpm';
  heart.patient_description = 'Regular heartbeat at 104 bpm.';
  for (const gate of file.tool_mastery_gates) {
    const line = gate.tool_id === 'stethoscope' ? lungs.patient_description+' '+heart.patient_description
      : gate.tool_id === 'vitals_bp' ? 'BP '+file.patient.vitals.bp+' · HR 104 bpm · RR 20 /min · SpO₂ 97% RA'
      : gate.tool_id === 'inspection_general' ? 'Breathing more slowly with less effort.' : '';
    if (line) gate.finding_summary = gate.finding_detail = line;
  }
  return file;
}
