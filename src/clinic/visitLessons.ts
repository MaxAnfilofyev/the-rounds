import type { CaseFile, SoapDraft } from '../types/rounds';
import { matchesCaseDiagnosis } from '../lib/clinicalEngine';

export type Guidance = 'Walkthrough' | 'Hints' | 'Supervised' | 'Check in' | 'On request';
export type CoachAction = 'stethoscope' | 'legs' | 'eyes' | 'case_exam' | 'touch' | 'urine_dipstick' | 'maya' | 'notes' | 'temperature' | 'otoscope' | 'throat' | 'rapid_strep' | 'possibilities' | 'plan' | 'finish';
export type Lesson = {
  id: string;
  skill: string;
  goal: string;
  hint: string;
  why: string;
  action: CoachAction;
  done: boolean;
};

export function temperatureLesson(file: CaseFile) {
  const name = file.patient.name.split(' ')[0];
  return name + '’s temperature is ' + file.patient.vitals.temp +
    '. That’s a fever. It tells us she’s unwell, but we still need to find out why.';
}

export function visitLessons(file: CaseFile, draft: SoapDraft, findings: readonly {toolId: string}[], asked: boolean): Lesson[] {
  const ear = file.case_id === 'pcp_001_otitis';
  const throat = file.case_id === 'pcp_002_strep';
  const intro = ear || throat;
  const checked = (id: string) => findings.some(f => f.toolId === id);
  const name = file.patient.name.split(' ')[0];
  const active = draft.differentials.filter(d => d.status === 'active');
  const ruled = draft.differentials.some(d => d.status === 'ruled_out' && d.ruleOutReason?.trim());
  const leading = active[0]?.condition;
  const matches = matchesCaseDiagnosis(file.case_id, leading);
  const choices = file.rx_options.filter(r => draft.selectedRxIds.includes(r.id));
  const reconsider = choices.find(r => !r.appropriate);
  const steps: Lesson[] = [];
  function step(id: string, skill: string, goal: string, hint: string, why: string, action: CoachAction, done: boolean) {
    steps.push({ id, skill, goal, hint, why, action, done });
  }
  step('history', 'Taking a history', 'Find out how ' + name + '’s symptoms started.',
    ear ? 'Choose Talk, then Leah. Try asking “Which ear hurts, and how does it feel?”' :
      !throat ? 'Ask what changed, when it began and what makes it better or worse.' : 'Choose Talk, then Maya. Try “When did swallowing start to hurt? Have you had a cough?”',
    'A history is the patient’s story. Let her describe what changed before you suggest an explanation.', 'maya', asked);
  step('note', 'Recording a clue', 'Save one clue from her story.',
    'In Medical records, choose Write Note in Your Own Words. Write one thing she told you and select Add.',
    'Label what she told you separately from what you measure. You can come back to both when deciding what fits.', 'notes', !!draft.subjectivePinned.length || !!draft.subjectiveNotes.trim());
  if (file.second_opinion_nudge.trigger_if_missed_tool === 'vitals_temp' || intro || file.second_opinion_nudge.secondary_missed_tool === 'vitals_temp') step('temp', 'Checking temperature', 'Let’s find out if she has a fever.',
    'Choose Tools, then Thermometer. Select Mouth to take a reading. I’ll record it for you.',
    'Febrile means having a fever. A temperature tells us about fever, but it can’t tell us the cause.', 'temperature', checked('vitals_temp'));
  const temp = intro && checked('vitals_temp') ? temperatureLesson(file) + ' ' : '';
  if (ear) {
    step('ears', 'Comparing eardrums', temp + 'Compare Leah’s ears.',
      'Use the otoscope, a light with a magnifier. Compare the shape and color on both sides, then record the finding in Case Notes.',
      'The eardrum is the thin membrane at the end of the ear canal. The other ear gives you a comparison. Look for a change in the shape of the eardrum, even if both ears look pink.', 'otoscope', checked('otoscope'));
  } else if (throat) {
    step('exam', 'Examining throat and neck', temp + 'What can you learn from Maya’s throat and neck?',
      'Inspect the throat with the penlight. Choose Neck nodes, then palpate (gently feel) below the jaw on both sides. Record the combined finding.',
      'The tonsils are at the back of the throat. The nearby lymph nodes are small structures that help fight infection.', 'throat', checked('inspection_general'));
    step('swab', 'Testing an idea', 'How could you check for strep?',
      'Open Tablet, choose Rapid strep and record the result.',
      'The throat’s appearance alone can leave several possibilities. A swab checks for evidence of strep.', 'rapid_strep', checked('rapid_strep'));
  } else if (file.case_id === 'pcp_003_asthma' || file.case_id === 'pcp_007_pneumonia') {
    const asthma = file.case_id === 'pcp_003_asthma';
    step('listen', 'Comparing breath sounds', 'What sounds different as she breathes in and out?',
      'Use the stethoscope. ' + (asthma ? 'Listen to the left lung, right lung and heart. Compare a lung with Normal.' :
        'Compare both lower lungs from behind, then listen to the heart.'),
      'Auscultation means listening to the body. Compare the same spot on each side and notice when the sound changes.', 'stethoscope', checked('stethoscope'));
  } else if (file.case_id === 'pcp_004_cellulitis') {
    step('shin', 'Comparing both legs', 'Have you compared the two shins?',
      'Choose Examine legs. Check both shins and compare the skin.',
      'Look for differences in color and swelling. One leg gives you a reference for the other.', 'legs', checked('inspection_general'));
  } else if (file.case_id === 'pcp_005_uti') {
    step('abdomen', 'Checking for tenderness', 'Where does gentle pressure hurt?',
      'Use Hands to compare the lower abdomen and both flanks.',
      'A flank is the side of the body between the ribs and hip. Record where pressure hurts and where it doesn’t.', 'touch', checked('inspection_general'));
    step('urine', 'Reviewing a urine test', 'What evidence could a urine test add?',
      'Open Urine tests and record the dipstick result.', 'Compare the result with her story and exam.', 'urine_dipstick', checked('urine_dipstick'));
  } else if (file.case_id === 'pcp_006_conjunctivitis') {
    step('eyes', 'Examining the eyes', 'How do the eyes differ?', 'Inspect the eyes and record what you see.',
      'Compare redness and discharge on both sides.', 'eyes', checked('inspection_general'));
  } else if (file.delivery) {
    const area = file.delivery.exam.area;
    step('exam-' + area, 'Examining the ' + area, 'What can you learn from the ' + area + '?',
      'Choose Inspect and record. Compare the finding with the patient’s story.',
      'Check whether the location matches the symptoms.', 'case_exam', checked('inspection_general'));
  }
  const evidence = !intro ? '' : ear ? (checked('otoscope') ? 'The right eardrum bulges. The left looks normal. ' : '') :
    (checked('rapid_strep') ? 'The swab was positive for strep. ' : '');
  step('possibility', 'Choosing a possibility', evidence + 'What might explain the findings?',
    'In Competing Possibilities, type your best idea and select Add.' + (evidence ? (ear ? ' Think about a middle ear infection.' : ' Consider strep throat.') : ''),
    'A differential diagnosis is a list of possible explanations. Start with the one that fits the most clues.', 'possibilities', !!leading);
  step('compare', 'Considering alternatives', 'Think of another explanation.',
    !intro ? 'Add another idea that could explain the same symptom.' : 'Add a second possibility, such as ' + (ear ? 'an outer ear infection.' : 'a viral sore throat.'),
    'Comparing two explanations helps you notice evidence that your first guess might miss.', 'possibilities', draft.differentials.length >= 2);
  step('reason', 'Ruling out an alternative', 'Which explanation fits less well?',
    '“Rule out” means setting aside an idea that doesn’t fit. Choose Rule out with reason beside that idea. Write the clue that changed your mind and select Rule Out.',
    'Rule out means setting an idea aside because the evidence points elsewhere. ' + evidence, 'possibilities', ruled);
  step('rank', 'Reviewing the evidence', 'Recheck your leading idea.',
    'Use Promote to #1 to put your strongest idea first, or add another possibility. ' + evidence,
    'Your first active possibility becomes your final answer. Compare it with your findings before deciding.', 'possibilities', matches);
  step('plan', 'Planning care', 'How would you help ' + name + '?',
    !intro ? 'Open Treatment plan. Choose a next step and an option that addresses your evidence.' : 'Check allergies first. In Treatment plan, choose a next step and select what you would offer. ' +
      (ear ? 'Compare pain relief with options for treating the infection.' : 'Use the swab result to guide your choice.'),
    !intro ? 'Explain what you expect your choice to change and how you would check whether it worked.' : 'Amoxicillin is an antibiotic, a medicine that treats certain bacterial infections. Pain relief has a different job. Review the reason beside each option.', 'plan', !!draft.planCategory && choices.length > 0);
  const antibiotic = draft.selectedRxIds.includes('rx_amoxicillin');
  const watch = ear && draft.selectedRxIds.includes('rx_watchful_safety');
  if (reconsider) step('review', 'Checking treatment choices', 'Review ' + reconsider.name + '.',
    'Look again at this choice in Treatment plan. ' + reconsider.detail,
    'Compare what the treatment does with the problem you found.', 'plan', false);
  if (intro) step('cause', 'Connecting treatment to the cause', 'How does your plan address the cause?',
    ear ? 'Pain relief helps Leah feel better. Compare oral amoxicillin with watching closely and arranging follow-up. Choose one approach for this visit.' :
      'Compare symptom relief with treatment for the cause. What did the swab tell you?',
    ear ? 'The problem in this case is behind the eardrum. Drops in the outer ear can’t reach it through an intact eardrum.' :
      'In this case, amoxicillin targets bacteria. Pain relief alone does not treat an infection.',
    'plan', !reconsider && antibiotic !== watch);
  step('finish', 'Explaining the plan', 'Ready to review the visit?',
    'Explain your choice in your own words. Choose Finish visit to compare your work with the case guide.',
    'The debrief shows what you checked, what you missed and what to practice next.', 'finish', false);
  return steps;
}

export function defaultGuidance(id: string): Guidance {
  switch (id) {
    case 'pcp_001_otitis': return 'Walkthrough';
    case 'pcp_002_strep': return 'Hints';
    case 'pcp_003_asthma': return 'Supervised';
    case 'pcp_004_cellulitis': return 'Check in';
    default: return 'On request';
  }
}
