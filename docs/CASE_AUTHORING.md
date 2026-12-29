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
