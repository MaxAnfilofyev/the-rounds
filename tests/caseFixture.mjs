import { blank } from '../scripts/case-template.mjs';
export function complete(id) {
  const d = JSON.parse(JSON.stringify(blank(id), (_, v) => (v === '' ? 'Sample content' : v)));
  Object.assign(d.patient, { age: 40, pain_level: 1 });
  Object.assign(d.patient.vitals, { temp: '37 °C', bp: '120/80', hr: '80 bpm' });
  d.tool_mastery_gates[1].finding_summary = d.patient.vitals.temp;
  d.tool_mastery_gates[2].finding_summary = d.patient.vitals.bp;
  d.rx_options[0].appropriate = true;
  d.care = {deferred: "Outpatient review in six weeks."};
  d.appearance = { signs: ['normal'], review: 'No visible skin changes at rest.' };
  d.delivery.exam.area = 'legs';
  d.sensory_media.auscultation_audio.lungs.file = 'text';
  d.sensory_media.auscultation_audio.heart.file = 'text';
  for (const k of Object.keys(d.delivery.review)) d.delivery.review[k] = true;
  return d;
}
