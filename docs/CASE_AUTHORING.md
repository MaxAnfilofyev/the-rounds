# Create a case

Start from a blank draft in the repository root. Use a new three-digit number and a short lowercase slug. The example below uses a fictional ID.

```sh
npm run case -- new pcp_008_example
npm run case -- check pcp_008_example
```

Edit `case-drafts/pcp_008_example.json`. The first check lists the fields you still need to fill in. Drafts stay out of the case selector and production build. Keep drafts fictional. Never put real patient information, credentials or private photos in these files.

## Review the visit in order

Mark each matching flag in `delivery.review` true after you check the section. Reopen the relevant flags whenever the underlying facts change. The flags record the creator’s judgment. Automated checks cannot verify medical accuracy.

| Section | What to write and verify |
| --- | --- |
| intake | Write the title, short selector label, subtitle, starting disclosures, vitals with units, budget and three practice steps. Compare the patient’s opening complaint with the briefing. Keep the diagnosis out of the opening. |
| patient | Use the stable contact ID `patient_leo` for any patient. Supply the actual name, greeting, language register, persona, knowledge boundaries, allowed actions, fallback, questions, matching keywords, replies and clue tags. Try an unexpected question. Check the shared avatar and Phonon voice. |
| companion | Use `mom_elena` for a companion of any relationship. Give them independent information. If absent, set `delivery.companion` false and remove that contact. |
| team | Set `rn_chloe` to the handoff note and `pharm_samir` to the pharmacist. Check allergies, history and units. Write separate prompts, greetings, personas and offline replies for the assistant and ICU nurse in `delivery.staff`. Review stage visibility, delegates and prior records where relevant. |
| chen | Set the attending’s greeting, persona, fallback and quick questions in `delivery.staff.attending_chen`. Write five `socratic_hints` for intake, focused exam, vitals, synthesis and treatment, in order. Match both second-opinion IDs to actual checks. |
| noor | Write one topic per lens in order — physics, anatomy, biology and chemistry. Each needs a short label, question, specific explanation and keywords. Check both suggested and free-form questions. Review glossary definitions, optional deeper exploration and both diagram panels. |
| exam | Pick `delivery.exam.area` from `exam-areas.json`. Write the patient description, visible finding and spoken reaction. Add relevant positive and negative details to `otherAreas`. Check side, pose, action, image, cue, vital values, rationale, accepted terms, time, chart summary and detail. The shared room offers a focused camera and an Inspect and record action. A new 3D lesion, procedure or sound needs its own implementation and browser test. |
| orders | Choose IDs from `src/data/catalogItems.ts`. Include each gate and order in `catalog_available`. Supply a summary, detail and status for each result in `delivery.orders`. Check the tray, bundles, distractions, medication choices, appropriateness and follow-up. Confirm an order reveals only that case’s result. |
| scoring | Set SOAP evidence, diagnosis, alternatives and rule-out reasons, correct next test, options, plan and feedback. Add accepted exact phrases and excluded diagnoses. Matching ignores case and punctuation. Provide starter ideas with suggested tests. Check one correct and one incomplete attempt, and compare the debrief with what the learner actually recorded. |
| review | Check clinical accuracy, accessibility, privacy, media rights, different screen sizes, AI and offline behavior. Confirm that no role, lab, explanation or note still describes another patient. |

Use a local patient visual under `public/media` and the corresponding `/media/...` URL, or leave it null. Supply meaningful alt text. Use `text` for unavailable patient audio. Supported lung audio is `synth:vesicular_normal`. For a simulated regular heart rhythm use a preset matching the pulse, such as `synth:heart_78bpm`. Never substitute a normal recording for an abnormal finding. Check the baseline comparison separately.

## Add the reviewed case locally

```sh
npm run case -- check pcp_008_example
npm run case -- publish pcp_008_example
npm run case -- check
npm run test:cases
npm run build
```

Publish adds the case to `src/data/cases` and registers its findings in `exam-areas.json`. It refuses to overwrite an existing case. The selector and next-case navigation discover it automatically. Publication here is local. It does not deploy or push to GitHub.

Run `npm run dev -- --mode adult` to review the shared 3D room with the local rig and voice assets installed. Check the 2D visit too. Before sharing, open the case after a different one and confirm that old chats, prompts and findings are gone. If you revise a published case, edit its live JSON and keep the matching patient description and overrides in `exam-areas.json` synchronized. Retest and commit both files together.

## Existing cases

`npm run case -- audit` lists the seven original cases that predate the guided format and flags selected mismatches. They remain playable. New cases and migrated cases must pass the build check. When migrating, compare the old case with a fresh draft field by field. Retain stable case and contact IDs. Review clinical content with a qualified reviewer before use in training.

## Visible findings in the 3D room

Fill in `appearance.signs` and `appearance.review` when you create a case.
Use `["normal"]` alone if there are no visible changes at rest. Document why in the review.
Otherwise combine the relevant presets from the list printed by the case creation command.
For example, use `["flushed", "guard-throat"]` for the corresponding external signs.
Breathing speed follows the respiratory rate in `patient.vitals.rr`.

Compare the model with the bedside cues, exam findings, and patient history.
Check laterality from the patient's perspective. Check both sides up close, while seated,
and after a position change. Keep internal findings in the relevant instrument view
and tenderness in the patient's response. Describe these distinctions in the review.
For a new visible sign, implement it in `src/clinic/appearance.ts` or `bedside.ts`,
register it in the case template and validator, and check its appearance before publishing.
Run `node tests/appearance.cjs` against the local 3D server on port 5195 to capture
a screenshot per case for visual review. This smoke test needs Chrome and playwright-core.

## Plan bedside care and reassessment

Complete the draft’s top-level `care` object. Choose one observable bedside action. If a response belongs in a later visit, replace the entire object with an explanation such as `{"deferred":"Review the outpatient test results at the next visit."}`. Mark `delivery.review.care` true after checking the action and its follow-up.

```json
{
  "effect": "observe",
  "label": "Comfort check",
  "action": "Pause for a rest",
  "intro": "Ask how the patient feels before and after a short pause.",
  "minutes": 5,
  "during": "I’ll sit here for a moment.",
  "response": "I feel a bit more comfortable. The ache is still there.",
  "recheck": "Ask about pain again and compare it with the first rating.",
  "pain": 3
}
```

- `observe` uses a seated conversation. Other effects include `ear` (right ear cloth), `throat` (cool sip), `drink` (water), `eyes` (right lash cleaning), `rest` (upright rest), `elevate` (right leg), `knee` (right knee movement) and `splint` (right wrist). Check the side, position, body model and appearance signs. Add a new renderer in `src/clinic/bedside.ts` and register the effect in `scripts/case-template.mjs` when needed.
- `minutes` advances the simulated interval for this action only. It leaves the learner’s visit budget unchanged. Write both spoken lines in the patient’s voice. Describe what persists. Check the history, allergies, prior medication timing, alerts and follow-up plan. Have a clinician review the outcome and timing before teaching from it.
- Optional `pain` sets the reported pain after reassessment on a 0–10 scale. Omit it if the patient did not report a new rating. Optional `rx` adds an appropriate plan ID to the draft. Only include it when the action actually delivers that plan. Skip it for partial measures.
- The `inhaler` trajectory belongs to Dana. New physiologic changes require a case-specific response in `src/lib/patientState.ts`, matching bedside sound and movement, and a test for repeat measurements. Keep the original findings available. Avoid assuming that every patient improves.
- Run `node scripts/cases.mjs check` and `node --test tests/cases.test.mjs`. In the adult room, open **Tools**, perform the action, advance time, check the patient's response and repeat the exam. Reopen Tools and confirm that the action cannot be given twice. Check that a new visit starts at baseline. The browser smoke tests are `tests/bedside-care.cjs` and `tests/asthma.cjs` (local port 5195, Chrome and playwright-core).
