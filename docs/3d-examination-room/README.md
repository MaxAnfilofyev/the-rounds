# The Rounds in 3D

**Design proposal · First playable visit · Case 2**

A learner walks up to Maya, asks what hurts, picks up a penlight and sees the white patches on her tonsils. The learner still has to decide what those patches mean, what to check next and how to explain the decision to Maya and her dad.

The first milestone is **one complete visit in one room**. Keep the existing educational game playable throughout development. This document describes a proposed mode. The images are concept art, and the times, scores and controls in them are illustrative.

![First-person room with Dr. Chen, Maya, Raj, instruments and a result card](room.png)

[Walk through the visit](#walk-through-the-visit) · [Implementation and acceptance tests](implementation.md) · [Earlier visual studies](#earlier-visual-studies)

## Design direction

Borrow the clinical structure of [Body Interact](https://bodyinteract.com/virtual-patient-simulator/) and the first-person interaction of [CURE](https://store.steampowered.com/app/2786550/CURE_A_Hospital_Simulator/). Give The Rounds its own identity through warm, stylized characters, close observation, natural conversation and a science tutor who follows the learner's decisions.

Each interaction should reveal evidence, practice a skill or help the learner understand a person. Walking is optional. A learner using only the toolbar must be able to finish the same visit.

## Walk through the visit

### 1. Brief the learner

![Briefing with three learning goals and an entry button](briefing.png)

Show the setting, patient, reason for visiting and up to three objectives. Keep the diagnosis and scoring criteria out of the briefing. Use the same pattern for each case, with goals appropriate to communication, diagnosis or treatment. Distinguish estimated play time from the case's simulated time budget.

For Maya, practice hearing from both family members, choosing a focused exam and explaining the next step. Enter directly beside the exam table. Resume an unfinished visit where the learner left it.

### 2. Find the people and equipment

In the [room concept](room.png), Maya is seated at the center, Raj sits beside her and Dr. Chen is available to the left. The lab card appears only after a result arrives. Keep the initial view clear so the learner can spot Maya holding her neck.

| Control | What happens |
| --- | --- |
| Talk | Choose Maya, Raj or Dr. Chen. Tapping a person opens the same conversation. |
| Examine | Choose a body region, instrument or patient position. Show relevant actions for the selection. |
| More | Reveal vitals, tests, calls, interventions and medications as the case permits. Keep the full tools catalog reachable. |
| Tablet | Open records, notes, orders, consultations and the care plan. Return to the same view on close. |

Use a small interaction cue on focus or hover and an optional **Show targets** control on touchscreens. Avoid labeling every object at once. On a phone, open one bottom sheet at a time. On a wider screen, use a side panel that leaves the speaker's face visible. Expand into the tablet when a report needs more space.

### 3. Talk at eye level

![Maya answering a question with a compact conversation beside her](dialogue.png)

Move the camera toward the speaker. Keep the last exchange, microphone, keyboard and **Save note** within reach. Let the learner switch speakers without losing the draft or transcript. Voice input starts only after an explicit tap. Always offer typing.

- **Maya** describes how swallowing feels and what happened at school.
- **Raj** can clarify onset and what he gave her at home. Keep his knowledge separate from Maya's.
- **Dr. Chen** coaches clinical decisions. Start with a chat shortcut and add her in-room character when a suitable model is available. She can ask, “What could you check below Maya's jaw?”
- **Dr. Noor** explores mechanisms. From a finding, offer a short definition, clinical context from Chen, a science question for Noor or a note. Hide topic filters until requested.

A sentence such as “Could you open your mouth and say ah?” can trigger a supported action. Keep a visible alternative. Clarify ambiguous requests before acting. A conversation alone cannot silently order a test or administer medication.

### 4. Examine the patient

| Learner action | What appears | What the learner does next |
| --- | --- | --- |
| Select the penlight and ask Maya to open her mouth | Focused view of both tonsils and the uvula, with zoom | Identify the patches and check the uvula's position before revealing labels |
| Select the neck and palpate below the jaw | Maya reacts and describes soreness. The exam reports what the learner feels. | Compare both sides and record tenderness separately from appearance |
| Use the thermometer | The device displays the measured value | Review it in the chart |
| Choose the cuff or stethoscope | Placement guidance, then a device reading or case audio | Interpret the result or ask Dr. Chen |
| Inspect another area, such as a foot | Available case imagery or a clearly identified fallback | Return without losing the unfinished throat exam |

Keep Maya appropriately clothed. Use a focused clinical image for internal anatomy. Support head, torso, legs and full-body camera presets separately from posture. Start seated. Later, add standing, lying down, turning, taking a deep breath and stepping onto a scale where the scenario warrants them.

### 5. Review evidence and make a plan

![Tablet with chart, progress, consultations and orders](tablet.png)

Let the learner review a single result in the room, dismiss it, then find it again in the chart. Use the tablet for comparing reports, reviewing history and allergies, ordering tests, writing notes and completing the assessment and plan. Avoid repeating the patient portrait when the room already provides that context.

The room image shows the **reviewed** test result. In assessment mode, show the unlabeled result first and ask for an interpretation. Offer an accessible equivalent. A learner should be able to distinguish a clue from confirmation. Return to the family to explain the plan before ending the visit.

### 6. Debrief the visit

![Timeline connecting actions to discoveries](timeline.png)

List each action in simulated time order with its finding or consequence. In this case, explain what became known. Reserve changes in physiology for scenarios that explicitly model them. Include the plan and family discussion after the last test, even though the sample timeline stops there.

![Performance and competencies with a science follow-up](skills.png)

Separate the three activity measures from demonstrated skills. Show which decision supports each skill, one missed opportunity and a question from Dr. Noor. For example, “Why might an infection in the throat make nearby lymph nodes tender?”

- Guided mode can show progress and optional hints. Intermediate mode can show totals without revealing missing actions. Independent mode can defer scoring until the end.
- Score appropriate decisions, including a justified decision to skip a test. Repeated clicks earn no extra credit. Derive denominators from the case rubric.
- A single visit provides evidence toward mastery. Carry progress into existing skill tracking and offer replay with less guidance.

## Earlier visual studies

These alternatives explain the design choices. They are optional references, not additional screens to build.

- [Three art directions](styles.png) compares realism, stylized 3D and illustration. Favor the middle treatment for characters and use reviewed clinical imagery for fine detail. The early parent concept is superseded by Raj in the case file.
- [Expanded toolbar](toolbar.png) shows explicit action categories. Keep these discoverable through the compact controls as the default.
- [Overhead clinic](clinic.png) explores navigation between rooms. Defer corridors, reception, a lab building, staff schedules, multiplayer and hospital management until a single visit is engaging.
