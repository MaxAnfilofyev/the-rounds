# PRD.md — The Rounds (Marina’s Medical Clinic Game)
**Tagline:** *From bedside observation to clinical judgment.*

## 1. Core Concept & Vision
- **Format:** Rotation-based medical clinic simulation combining mystery/deduction, real bedside observation, multi-person clinical communications, sensory clues (visuals + audio), modular interactive models, and a Socratic AI Attending.
- **Learning Philosophy:** **Skill Deconstruction (Skill Tree)** + **Flow** (gradual complexity scaling). Zero Duolingo-style streaks, hearts, leaderboards, or rote worksheet grinding.
- **Two-Pane UI:**
  - **Left Pane — Digital Case Folder (EHR):** Tabbed chart (`Bedside View`, `Comms & People`, `Order Sets / CPOE`, `SOAP Note`).
  - **Right Pane — Socratic Attending:** Always-available AI mentor that teaches via guided questioning, never hands over the diagnosis directly, and anchors every nudge to concrete clues in the chart.

## 2. Visual Aesthetic & Media Formula
- **Calm Botanical Print-Journal Aesthetic:**
  - Warm paper background (`#fbfaf5`), deep slate-green ink (`#112f2b`), soft jade accent (`#056854`) for normal/fixes/treatment targets, muted ochre/amber (`#a04f24`) for red flags/abnormalities.
  - Typography: crisp serif headings, clean sans-serif body, monospace for vitals/labs/codes.
- **Annotated Scientific Cutaway Plates (Non-Interactive Debrief Diagrams):**
  - Use high-detail generated raster plates (Nano Banana) styled in Calm Botanical Print-Journal inks for **non-interactive comparative anatomy and process cutaways** (*Left:* Normal / Baseline vs. *Right:* Pathologic / Confirmed Mechanism) with crisp annotations, leader lines, and click-to-zoom full-screen inspection.
- **Interactive Vector SVGs (Live Science Micro-Models & Fallback Schematics):**
  - Reserve deterministic vector SVGs for **live, manipulable physics/biology/chemistry micro-models** (sliders, toggles, pressure curves, molecular barrier probes) and zero-cost flow-schematic fallbacks obeying strict anti-clipping legibility rules.
- **Unlabelled Patient Visuals (Bedside Scenes & Exam Overlays):**
  - Keep bedside patient scenes and close-up exam overlays (e.g., otoscope views, subtle scleral icterus, rashes, posture) **unlabelled** so Marina spots the clinical clue herself.
- **Socratic Science Mentor (Dr. Noor Al-Mansoor, PhD):**
  - Optional, zero-time-cost Socratic science tutor inside Debrief Science Labs and the `Roots · Science` map so Marina can peel back first-principles Physics, Biology, Chemistry, and Anatomy through guided questioning whenever curious.
- **Web Audio (Auscultation):**
  - Short looping local `.mp3`/`.wav` clips mapped to chest/lung/heart exam zones with a toggle to play the **normal baseline** side by side.

## 3. Chart Entry Modes (Fresh Intake vs. Longitudinal History)
- **Fresh Intake (Default in Stage 1 / Early ED):** Vitals and exam fields open **blank** and fill only via Marina's manual actions or explicit delegations.
- **Longitudinal / Prior-Workup Start (ICU Handoffs, Ortho Consults, Pathology):**
  - Pre-populates prior notes, historical vitals trends (`historical_vitals_series`), earlier imaging (`prior_imaging_refs`), and a *"What You've Already Tried"* log (`prior_treatments_tried`).
  - The cognitive challenge shifts from gathering baseline info to **spotting decompensation trajectories**, re-reading prior artifacts with fresh eyes, and avoiding repeated failed treatments.

## 4. Progression Ladder & Assistant Upgrades (Tactical → Strategic)
Modeled after *Civilization*'s transition from manual control to delegation:
1. **Stage 1 — Medical Assistant / Primary Care (Leisurely, Hands-On):**
   - *Pace & Budget:* 15–20 simulated minutes (unhurried, soft budget), no strict timer.
   - *Tool UI:* Pre-selected **Starter Tray** (3–5 basic tools: inspection of eyes/tongue/skin/ulcers, pulse, height/weight/circumference, breath/odor, stethoscope, otoscope).
   - *Assistant Tier:* **Solo** (Marina performs checks manually with micro-step placement prompts like *"Right arm, sleeve pushed up"*).
2. **Stage 2 — Urgent Care / Junior Clinician (Focused + First Order Sets):**
   - *Pace & Budget:* Soft 15-minute visit budget + turn/cost cap.
   - *Tool UI:* Unlocks **Pinned Quick Bar + Full Catalog ("All Exams, Labs & Rx")** so the game stops pre-filtering only the right tools. Adds rapid swabs, urine dipstick, X-ray, basic CBC/metabolic panel, and **CPOE Order Sets**.
   - *Assistant Tier:* **Medical Assistant (MA)** — handles routine intake and literal orders; higher chance of *incomplete scope* or *rushed/ambiguous notes*.
3. **Stage 3 — Emergency Room / Shift Lead (Time-Sensitive + Parallel Delegation):**
   - *Pace & Budget:* Active clock + stability tradeoffs (e.g., CT scan pulls an unstable patient off monitoring / adds minutes).
   - *Tool UI:* Adds EKG, bedside ultrasound, ABG, CT scan, and expanded pharmacy formulary.
   - *Assistant Tier:* **ER Nurse (RN) + Tech** — parallel workflows, faster turnaround, fewer omissions; *anchoring traps* or subjective ambiguities can still occur under shift pressure.
4. **Stage 4 — ICU / Chief Diagnostician (High-Stakes + Systems Thinking):**
   - *Pace & Budget:* Evolving vitals every few turns; complex polypharmacy/comorbidities; frequent `icu_handoff` entry mode.
   - *Tool UI:* Full telemetry, ventilator/O₂ settings, cultures, advanced imaging, drug-interaction checks.
   - *Assistant Tier:* **ICU Nurse** — high reliability, proactive flagging of subtle vital trends, manages complex drips/order sets; player focuses on strategy and overriding contradictions.

## 5. Core Clinical & Learning Mechanics
- **Multi-Person Comms (`Comms & People` Tab — Replaces Patient-Only Interview):**
  - Marina can communicate with *anyone* involved in the case, not just the patient (nurses, MAs, family/caregivers, consulting physicians, pharmacists).
  - Each contact has an availability state:
    1. **In Person (`in_person` — Live Chat):** Immediate back-and-forth with realistic imperfections (`vague_timeline`, `lay_phrasing`, `omits_until_asked`, `unreliable_recall`).
    2. **Text / Page (`text_page` — Async):** Brief message thread with specialists or off-unit staff (costs simulated minutes).
    3. **Off Shift / Notes Only (`notes_only`):** Unavailable to question live (e.g., previous-shift nurse, admitting physician, paramedic); Marina can only read the static handoff note they left—rewarding careful reading and spotting missing context.
- **Scaffolding Fade & 3-Step "Explain-to-Unlock" Mastery Gate:**
  - Per-skill tracking (`vitals_bp`, `vitals_temp`, `otoscope`, `blood_sugar`, etc.):
    1. **Level 1 — Guided Execution:** Attending asks for one action and explains the **patient-specific "why"** (linking the vital to *this* patient's condition, not just textbook physics).
    2. **Level 2 — Justify the Check:** Attending prompts *"Why is this relevant for this patient right now?"* Plain English passes initially; nudges weave in clinical terms (*hypotension*, *perfusion*, *dehydration*, *tachycardia*).
    3. **Level 3 — Earned Autonomy & Delegation:** Passing across multiple distinct scenarios flips the skill to **Mastered**, unlocking MA/RN delegation and CPOE Order Set bundling.
- **Customizable Pinned Quick Bar & Full Catalog (Tests + Prescriptions):**
  - Stage 1 shows a small starter tray. Stage 2+ exposes an unfiltered, expandable catalog (`Physical Exams`, `Point-of-Care & Labs`, `Imaging`, `Medications & Formulary`) alongside a player-customizable **Pinned Quick Bar** so Marina practices clinical selection instead of clicking the only buttons on screen.
- **Open-Ended "Wild Goose Chases" + Soft Visit Budget:**
  - Marina can inspect *any* body part or ask *any* tangential question; the AI responds realistically even if normal/irrelevant while deducting 1–2 simulated minutes from the soft visit budget.
- **SOAP Note Workspace (`S` / `O` / `A` / `P`):**
  - **S (Subjective):** Highlights from live chats, pages, and prior notes.
  - **O (Objective):** Measured vitals, physical findings, labs/imaging, and longitudinal trends.
  - **A (Assessment):** Ranked **Differential Diagnosis** (top 2–3), confidence tag (*hunch* vs. *firm call*), and *"Which single next test breaks the tie fastest?"*
  - **P (Plan):** Actionable next step (reassurance, watchful waiting, medication from formulary, follow-up, referral, or stabilization).
- **Effortless Terminology:**
  - Lightly underlined medical terms with **1-click root-word tooltips** (plain English + Greek/Latin breakdown) and a **Passive Pocket Glossary** that auto-logs clicked terms.
- **Trust-But-Verify Delegation & Second-Opinion Safety Net:**
  - Occasional flawed handoffs: *incomplete scope*, *ambiguous subjective note*, or *anchoring trap*.
  - Optional pre-discharge **Second-Opinion Nudge** fires only when a genuinely relevant, low-cost check was skipped—never blocking discharge with forced checkboxes.
- **Non-Destructive Debrief Patterns:**
  - **Ruled-Out / Revised Hunch Log (Tombstone Pattern):** Wrong differentials or fallen-for handoff traps stay in the chart as quiet struck-through entries with a 1-line reason.
  - **Known vs. Untested Split:** Debrief explicitly separates *What the Chart Already Proved* from *The One Missing Check*.

## 6. Data Architecture (`CASE_SCHEMA.json` & `player_state.json`)
- **Standalone Static JSON per Case** containing:
  - `case_id`, `title`, `stage` (1–4), `specialty`, `assistant_tier`, `entry_mode` (`fresh_intake` | `icu_handoff` | `specialty_consult_history`), `budget` (`time_minutes`, `max_questions`, `test_cost_cap`).
  - `patient` (`name`, `age`, `status`, `chief_complaint`, `interview_behavior`, `vitals` ground truth).
  - `contacts` (`id`, `name`, `role`, `availability`: `in_person` | `text_page` | `notes_only`, `persona_prompt`, `static_note`).
  - `prior_record` (`hospital_day`, `prior_treatments_tried`, `historical_vitals_series`, `prior_imaging_refs`, `decompensation_trigger`).
  - `sensory_media` (`patient_visual`, `exam_overlays`, `auscultation_audio` with `baseline_comparison`).
  - `suggested_starter_tray` (Stage 1) vs. `catalog_available` (Stage 2+) & `rx_options`.
  - `tool_mastery_gates` (`tool_id`, `placement_micro_step`, `patient_specific_rationale`, `level_2_prompt`, `required_terms`, `mastery_threshold_cases`).
  - `delegated_handoffs` (`role`, `summary_note`, `reliability`, `flaw_type`, `hidden_reality`).
  - `wild_goose_chase_defaults`, `glossary_terms`, `soap_ground_truth`, `second_opinion_nudge`, `svg_debrief` (`left_panel`, `right_panel`), `debrief_known_vs_untested`, `socratic_hints`.
- **`player_state.json` (LocalStorage):** Tracks `skills` (`level`, `rationale_passes`, `terms_used`, `delegation_unlocked`), `pinned_quick_tools`, `custom_order_sets`, and `pocket_glossary`.

## 7. Build Plan & Smoke-Test Gate
- **Tech Stack:** Static HTML/React + CSS + local JSON + localStorage; zero-cost static hosting (**Cloudflare Pages** once ready to share; local dev server in **Antigravity** during prototyping).
- **5-Case Smoke-Test Gate (V1 Holiday Break):** Build 3–5 complete cases end-to-end (Stage 1 Primary Care `fresh_intake` + one Stage 2/3 preview with `contacts` and `prior_record`). Verify:
  1. Blank-chart start (`fresh_intake`) vs. pre-populated history (`icu_handoff` / `specialty_consult_history`) both feel clear.
  2. Multi-contact `Comms & People` availability states (`in_person`, `text_page`, `notes_only`) work naturally.
  3. Two-panel SVG diagrams obey anti-clipping rules and stay legible.
  4. Socratic Attending never gives away the diagnosis early.
  5. Pinned Quick Bar vs. Full Catalog prevents "pre-selected right answer" hints.
- **V2 (Post-Break / Stretch):** Full Stage 2–4 progression, custom CPOE Order Set builder, evolving ICU vitals, interactive physics/cell slider simulations, and **2-Player Co-Op Mode** (splitting `in_person` bedside comms from `Order Sets` / `Labs` / `text_page` consults across two screens).

---

## 8. Decay-Aware Mastery Addendum (Spaced-Retrieval Discipline)

### 8.1 Why Decay-Aware Mastery Works (With One Guardrail)
If Marina unlocks `vitals_bp` delegation on Day 1, stops using it for two weeks, and then misses a hypotension clue in a new case, the system recognizes that her **effective mastery** has decayed—not just her raw badge count.

The guardrail is **how it surfaces**:
- **Never strip her title or lock the whole clinic.** Demoting rank kills morale.
- **Demote the skill node and re-arm the scaffolding.** A single node (`vitals_bp` or `ot- / -itis` recall) drops from `Mastered (Level 3)` back to `Needs Refresher (Level 2)`.

### 8.2 How the "Second-Opinion / Attending" Trigger Works
- **Missed Recall / Missed Check:** *"Hold on—you walked past the orthostatic BP check on a dizzy patient. Let's put a quick refresher flag on `vitals_bp`."*
- **Targeted Micro-Check (Not a 20-Question Quiz):** One *patient-specific* rationale prompt or one manual placement before delegation re-enables.
- **Time-Decay Queue (Background, Not Nagging):** Each skill tracks `last_practiced_at` and a `stability_days` interval. When retrievability dips, the game schedules a callback clue or returning patient rather than blocking progress.

### 8.3 Skill Tree Structure + Goals
- **Foundations (Atomic Sub-Skills):** `inspection_eyes`, `vitals_bp`, `vitals_temp`, `otoscope`, `roots_itis_algia`, `interview_timeline`.
- **Integration (Cross-Skill Chains):** `differential_ranking`, `order_set_scope`, `handoff_audit`, `soap_plan_safety`.
- **Goals (Session & Break Milestones):**
  - *Case goal:* Solve with zero unverified red flags + complete `Known vs. Untested`.
  - *Rotation goal:* Earn delegation on 2–3 core skills in a stage.
  - *Break goal:* Complete the 5-case smoke test and clear 1 cross-specialty callback without a hint.

### 8.4 Minimal State Patch (`player_state.json`)
```json
{
  "skills": {
    "vitals_bp": {
      "level": 3,
      "effective_level": 2,
      "rationale_passes": 2,
      "last_practiced_at": "2026-12-26T04:00:00Z",
      "stability_days": 5,
      "delegation_unlocked": false,
      "refresher_reason": "Missed hypotension check in prior case; re-verify rationale once."
    }
  }
}
```

Rule of thumb: **time decay** quietly schedules callbacks; **missed clinical checks** trigger an immediate, 1-question Attending refresher; and **passing that single refresher** restores delegation without re-grinding Level 1.

---

## 9. Depth-Peeling Spiral & Flow-Aware Case Director

### 9.1 Orthogonal Progression: Canopy (Clinical Craft) × Roots (Deeper Science)
Marina starts in a tactile, play-like bedside room without heavy science prerequisites and peels deeper layers only when curious or ready:
1. **Layer 1 — Bedside Craft & Play:** Hands-on observation, listening, and building comfort with starter tools.
2. **Layer 2 — Anatomy & Clinical Patterns:** Comparing healthy baselines to abnormal clues and ranking competing possibilities.
3. **Layer 3 — Mechanism & Pharmacology:** Explaining *why* a treatment reaches its target while delegating mastered routine checks.
4. **Layer 4 — First-Principles Science (Bio / Chem / Physics):** Optional 60-second interactive micro-models inside Case Debriefs (e.g., Eustachian hydrostatic pressure vs. head-tilt angle; bacterial peptidoglycan cell wall vs. viral capsid & intact eardrum barrier).

### 9.2 State & Player Agency (`player_state.json`)
- **`concepts`:** Tracks Anatomy, Physics, Biology, and Chemistry roots across four non-punitive depth stages (`unseen` → `intuition` → `deep_dive` → `applied`) with `last_seen_at` and `stability_days`.
- **`scaffolding_override`:** Persisted **Guidance Level** toggle (`auto` | `guided` | `freeform`) in the Rounds Map so Marina can choose **Adaptive (Flow)**, **Guided**, or **Independent** clinical mode at any time.
- **Flow-Aware Case Director (`src/lib/caseDirector.ts`):** Recommends the next step using strict priority — (1) calm single-skill refresher if decayed/missed, (2) consolidation after a bumpy round, (3) optional Debrief Science Lab invitation after a clean win, (4) advancing along the 5-case Spiral introducing **at most one new cognitive dimension per rotation**.

## 9. Google Sign-In, BYOK AI Conversations & Reference Strategy

- **Google Sign-In & Cloud Sync (`src/lib/firebase.ts`):** Uses Firebase Authentication (`GoogleAuthProvider` + `signInWithPopup`) with automatic fallback to local offline play. Signed-in progress (`skills`, `concepts`, `term_mastery`, `scaffolding_override`, pinned tools, order sets, recently looked up terms, and completed cases) syncs to a named Firestore Enterprise database (`the-rounds-db`) scoped strictly to `playerProgress/{userId}`.
- **BYOK Conversation AI Admin (`AdminAiSettingsModal.tsx`, `server.js`):** Signed-in players can bring their own **Gemini** or **OpenAI** API key via **AI Settings**. Keys are saved server-side only in `userAiSettings/{userId}` (denied to all browser reads/writes in `firestore.rules`) and proxied through `POST /api/chat` after verifying the caller's Firebase ID token. When offline, unconfigured, or unreachable, conversations seamlessly fall back to the built-in deterministic engine (`src/lib/clinicalEngine.ts`) for road trips.
- **Per-Character Guardrails & Stage-Scaled Terminology:** Each `CaseContact` defines `knows`, `does_not_know`, `can_do`, `cannot_do`, `reliability` (`completeness`, `accuracy`, `distortions`), `language_register` (`nonverbal | child | lay | clinical`), `responsiveness` (`responsive | nonverbal_infant | unresponsive`), `terminology_expectation`, and `disclosure_by_stage`. Colleagues mirror plain English into clinical terms at Stage 1, gently clarify missing specifics at Stage 2, and expect concise clinical handoffs at Stages 3–4.
- **3-Depth Medical Term Bridge & Click-Fade Mastery:** The standalone top-bar **Pocket Glossary** button is retired in favor of universal 1-click term hints (`GlossaryTooltipPopover.tsx`) with:
  1. Instant offline plain-English meaning + Greek/Latin roots.
  2. **Diagram & Ask Dr. Noor →** button jumping straight to the linked anatomical cutaway plate & Socratic science tutor.
  3. Curated external **"Learn more"** links (Wikipedia, WebMD, Mayo Clinic, OpenEvidence, Grokipedia, MedlinePlus search) rather than regenerating encyclopedic content or iframing sites that block framing.
  - Terms used naturally in Marina's free-text messages increment `term_mastery[key].used_count`, promote linked science concepts to `applied`, and quietly fade their dotted underlines (still clickable). A compact **Recently Looked Up Terms** card lives inside **Rounds Map → Roots · Science**.
- **Clinical Photography & Symptom Congruence:** Conceptual/anatomical teaching diagrams (such as the Debrief cutaway plate) may use illustrated plates, whereas **all patient photos and clinical exam imagery** must be photorealistic clinical photography encoding subtle or obvious symptom-congruent cues (for example, mild cheek flushing and subtle right-ear guarding without outer pinna swelling for AOM; in future cases, findings under clothing or footwear remain concealed until the clinician exposes/examines that region). Every patient photo prompt must include **`patient.pain_level` (0–10)** and matching `pain_description` by default so facial affect, posture, and brows match actual discomfort (explicitly forbidding smiling or cheerful posing when pain is moderate or higher).
- **Microphone Speech-to-Text Dictation (`src/lib/useSpeechDictation.ts`):** All interactive conversation threads include an icon-only microphone toggle powered by the Web Speech API that transcribes directly into the editable message input so Marina can review or refine her wording before tapping Send (never auto-sends).

---

## 10. Visual Media Policy & Patient-Grounded Image Generation

To maintain clinical immersion and pedagogical clarity:

1. **Bedside & Physical Exam Views → Realistic Clinical Photography**
   - Whenever the learner looks at a patient (bedside intake view or any focused physical inspection such as tonsils & uvula, neck nodes, eyes, legs, skin, hands, feet, arms, abdomen, nose, or outer ear), the app renders a realistic clinical photograph rather than a cartoon or schematic.
   - All on-demand exam photos generated via AI image APIs (Gemini `gemini-3.1-flash-image` with fallback to `gemini-3.1-flash-lite-image` / `gemini-2.5-flash-image`, or OpenAI `gpt-image-1`) are **grounded to the patient's original bedside reference photograph** (`inlineData`) so facial features, skin tone, hair, age, and exam-room lighting remain congruent across views.
2. **Scientific Explanations & Debriefs → Cutaway Illustrations / Interactive Simulations**
   - Anatomical/physiological mechanisms (e.g., middle-ear effusion, bronchiole constriction, alveolar consolidation, dermal bacterial spread, lower vs. upper urinary tract anatomy) are presented as clean two-panel cutaway scientific diagrams or interactive simulations.
3. **Generate Once, Serve Globally (Cross-Account Persistence)**
   - Generated exam photos are stored persistently in Cloudflare KV (`EXAM_IMAGES`, keyed by `exam-v3:<caseId>:<area>`) and served with immutable HTTP caching (`Cache-Control: public, max-age=31536000, immutable`). Once any account generates a photo for a `(caseId, area)` pair, every subsequent request from any account receives the saved image directly without regenerating.

---

## 11. Expanded Clinical Case Curriculum (v0.2 — 7 Playable Cases)

| Case ID | Room | Patient | Core Diagnosis | Key Differentials to Rule Out | Primary Diagnostic / Exam Skills |
|---------|------|---------|----------------|-------------------------------|----------------------------------|
| `pcp_001_otitis` | Room 2 | Leo Alvarez (7y) | Acute Otitis Media | Otitis Externa, Viral URI | Bilateral otoscopy, vital signs, watchful waiting vs. amoxicillin |
| `pcp_002_strep` | Room 3 | Maya Patel (11y) | Group A Strep Pharyngitis | Viral Pharyngitis, Mononucleosis | Oropharyngeal inspection, cervical lymph node palpation, Centor score, rapid strep |
| `pcp_003_asthma` | Room 4 | Devon Brooks (9y) | Acute Asthma Exacerbation | Pneumonia, Aspirated Foreign Body | Lung auscultation (expiratory wheezes), SpO2/RR triage, bronchodilator + oral steroid |
| `pcp_004_cellulitis` | Room 5 | Rosa Delgado (54y) | Non-Purulent Cellulitis | Deep Vein Thrombosis (DVT), Contact Dermatitis | Focused lower-extremity skin inspection, border marking, outpatient cephalexin |
| `pcp_005_uti` | Room 6 | Hannah Kim (24y) | Acute Uncomplicated Cystitis | Acute Pyelonephritis, Vaginitis | Abdominal/CVA tenderness check, urinalysis interpretation, targeted nitrofurantoin |
| `pcp_006_conjunctivitis` | Room 7 | Owen Gallagher (6y) | Acute Bacterial Conjunctivitis | Corneal Abrasion / Keratitis, Orbital Cellulitis | Focused ocular inspection, photophobia/corneal red-flag screen, topical antibiotic |
| `pcp_007_pneumonia` | Room 8 | Arthur Okafor (62y) | Community-Acquired Pneumonia | Acute Viral Bronchitis, Heart Failure | Focal lung auscultation (RLL crackles), CURB-65 outpatient triage, CAP antibiotic regimen |

---

## 12. Medical Mystery & No-Spoiler UX Principles

Every clinical encounter in **The Rounds** is designed as an active **medical mystery** where the learner observes, hypothesizes, and decides—never a pre-solved checklist:

1. **No Auto-Selected Exam Areas & No Spoiler Captions:**
   - Opening the **Focused Exam** tab starts with no body area selected (`examArea = ''`) so the learner explicitly chooses what to inspect (and no AI image generation credits are spent unprompted).
   - Clinical exam photos do **not** display pre-written diagnostic findings underneath the image. The learner inspects the photo themselves and records their own observations in Case Notes; Dr. Chen provides Socratic hints only when asked.
2. **Universal Starter Tool Tray:**
   - The default bottom hotbar contains only universal bedside physical exam tools (**Physical Exam**, **Thermometer**, **BP/Vitals**, **Stethoscope**). Case-specific diagnostic tests (e.g., Rapid Strep Swab, Otoscope, Urinalysis, Chest X-Ray) live in the **Catalog / More Tools** menu so the tray never telegraphs the diagnosis.
3. **Realistic Information Boundaries for Team Contacts:**
   - **Pharmacy (Samir Patel, PharmD)** is remote and starts with a neutral consult greeting—never volunteering a diagnosis or medication before the clinician shares the patient's weight, allergies, and working assessment.
   - **Attending Mentor (Dr. Chen)** dynamically references the active room and patient, offering Socratic questions rather than giving away answers.
   - **Science Tutor (Dr. Noor)** grounds every explanation and cutaway diagram in the active case's physiology (never leaking another case's anatomy).
