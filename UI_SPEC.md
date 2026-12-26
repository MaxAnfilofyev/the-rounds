# UI_SPEC.md — The Rounds (Frontend Layout & Interaction Specification)

## 1. Visual System & Aesthetic
- **Theme:** Calm Botanical Print-Journal (no neon gamification, hearts, or streak badges).
- **Palette:**
  - Background (warm paper): `#fbfaf5`
  - Primary ink (deep slate-green): `#112f2b`
  - Accent / normal / action target (soft jade): `#056854`
  - Alerts / abnormalities / refreshers (muted ochre/amber): `#a04f24`
- **Typography:** Crisp serif headings, clean sans-serif body text, monospace for vitals, lab values, and timestamps.

## 2. Core Layout: Non-Modal 3-Panel Workspace + Full-Width Docks
Keep a fixed, non-overlapping desktop layout (`100vh`) with **zero modal drawers** for core gameplay. Only the layout *density* grows from Stage 1 to Stage 4; the spatial zones stay constant so the player never has to relearn the UI.

1. **Top Strip (Slim Context Bar):**
   - Left: Game title (`The Rounds`), Stage/Role, Patient name & age, Chief Complaint.
   - Center: `entry_mode` badge (`Fresh Intake` vs. `ICU Handoff` / `Prior Workup`), soft visit-time progress bar.
   - Right: `Pocket Glossary` toggle, `Rounds Map & Skill Tree` modal trigger, and `Save & Exit`.

2. **Left Panel — Communications & Team (Unified Cast + Delegation):**
   - **No separate Attending rail and no separate Team Delegation widget.** Every character in the case—including the Attending Coach—lives in **one compact, single-row portrait strip** at the top of this panel.
   - Clicking any portrait loads their view/thread directly below the strip (keeping Center and Right panels visible):
     - **In Person (`in_person` — e.g., Patient, Family, Current Nurse/MA):** Live chat input + optional `Voice` button slot (for future audio/voice mode) + quick prompt chips.
     - **On Call (`text_page` — e.g., Pharmacy, Specialist):** Short async message/email thread with a simulated time cost.
     - **Off Shift (`notes_only` — e.g., Admitting MD, Prior Shift Nurse):** Read-only static handoff note with `[+ Log to Notes]` highlight actions (no text input).
     - **Attending Coach (e.g., Dr. Chen):** Same thread UI, clearly badged **`No Time Cost`**. Handles Socratic hints, Level 2 *"Explain-to-Unlock"* rationale checks, Second-Opinion nudges, and **Skill Decay Refresher** prompts (surfaced via a quiet amber indicator dot on the portrait).
   - **Inline Delegation (Capabilities, Not a Separate Panel):** Contacts with `can_delegate: true` (MA, ER RN, ICU RN, Pharmacy) display actionable task chips inside their own conversation panel.
     - Skills mastered via *Explain-to-Unlock* are clickable (`[Delegate: Measure Vitals]`); unmastered skills appear locked with the prerequisite reason.
     - Active delegated tasks display as status badges on that contact's portrait card (e.g., `Working • 3 min`) so parallel workflows stay visible.

3. **Center Panel — Active View (Competing Lenses):**
   - The player switches between mutually exclusive visual views (never stacked on top of each other):
     1. **`Bedside Room`:** Full-room unlabelled patient raster visual (subtle visual clues) and quick context.
     2. **`Focused Exam`:** Zoomed-in view of the active exam zone (e.g., Ear Scope, Throat, Skin, Eye) + audio auscultation toggle (with baseline comparison).
     3. **`Lab & Test Results`:** Structured lab values, imaging, and (in `icu_handoff` / `specialty_consult_history` modes) historical trend graphs and prior imaging.
   - Every actionable finding includes a direct **`[✓ Record to Case Notes]`** button.
   - **No duplicate vitals readout** underneath the bedside image. Once measured or delegated, vitals flow straight into the Right Panel.

4. **Right Panel — Living Case Notes (Always Visible, Single Source of Truth):**
   - Never hidden behind a tab—eliminates tab-flipping cognitive load while examining the patient or talking to contacts.
   - Four continuous sections with plain-language headings:
     - **Patient's Story** *(Subjective clues logged from chats, pages, and prior notes)*
     - **Checks & Findings** *(Single home for measured vitals, exam findings, and lab results)*
     - **Competing Possibilities** *(Ranked list of top 2–3 hunches with confidence tags; ruled-out items stay visible as quiet struck-through entries with a 1-line reason)*
     - **Action Plan** *(Next steps: watch & wait, medications, tests, follow-up, or referral)*

5. **Bottom Dock — Balanced Full-Width Tool & Catalog Bar:**
   - **Left/Center (Expanded):** *Minecraft*-style numbered **Pinned Quick Tools** hotbar (`[1]–[6]`) + `[Customize Hotbar]` button, persisted to `player_state.pinned_quick_tools` in `localStorage`.
   - **Right:** **`All Tests & Labs`** (searchable full catalog) and **`Routine Test Bundles`** (order sets).

## 3. Plain-Language Copy Rules (No Jargon Gatekeeping)
Replace internal medical acronyms in the visible UI with intuitive layperson labels (the actual clinical term can appear subtly in parentheses or via 1-click root-word tooltips):
- `SOAP Note` → **Living Case Notes** (*Patient's Story*, *Checks & Findings*, *Competing Possibilities*, *Action Plan*)
- `CPOE / Order Sets` → **Routine Test Bundles**
- `Differential Diagnosis` → **Competing Possibilities**
- `Otoscopy` → **Ear Exam** / **Ear Scope**
- `Auscultation` → **Listen with Stethoscope**
- `Vitals` → **Vital Signs** / **Basic Checks**

## 4. Progressive Disclosure by Stage
| Zone | Stage 1 (Primary Care Solo) | Stage 2 (Urgent Care) | Stage 3–4 (ER / ICU) |
| :--- | :--- | :--- | :--- |
| **Left Panel (Portraits)** | Patient + Attending (2–3 portraits) | Adds Family, MA, Off-Shift MD, Pharmacy | Adds ER/ICU RN & Specialists with parallel task badges |
| **Center Panel (Views)** | `Bedside Room` + `Focused Exam` | Adds `Lab & Test Results` | Adds `Prior Record` trends / decompensation logs |
| **Bottom Dock** | 3–5 pre-selected Starter Tools | Full Pinned Hotbar (`[1]–[6]`) + `All Tests & Labs` + `Routine Test Bundles` | Full catalog + pharmacy formulary |

## 5. Key Interaction & State Rules
- **Compact Progressive-Disclosure Cast Bar:** The Left Panel keeps only the active contact expanded (`avatar + name + status`) while other contacts collapse into compact circular avatar chips (and Stage 2–4 off-room team members tuck behind a `+N Team` disclosure pill), preserving vertical space for conversation.
- **Adaptive Clinical Guidance Fade Across All Four Scaffolds:**
  1. *Suggested questions:* Full starter chips in Stage 1 / novice → reduced in Stage 2 → zero in Stage 3–4 / mastered.
  2. *Conversation → Case Notes capture:* Players click any chat bubble or highlight any passage to add to `Living Case Notes`. Stage 1 softly highlights key passages and offers an editable auto-suggested summary; Stage 2 removes highlights so the player selects & edits raw text; Stage 3–4 removes auto-suggestions completely so the player formulates notes in their own words.
  3. *Living Case Notes vital prompts:* `"-- (Check needed)"` placeholders fade from full → minimal → blank clinician sheet.
  4. *Competing Possibilities:* Shifts from optional starter ideas in Stage 1 to pure free-form hypotheses (plus *"How I'll test / rule this out"* planning) in Stage 2–4 so the case remains a genuine medical mystery.
- **Fitted Active View + Fullscreen Lightbox:** The Center Panel scales the bedside scene and circular zoom lens to fit the viewport with no scrollbar on desktop; clicking any patient or exam image opens a full-screen zoomable Lightbox (`<dialog>`).
- **Variable Case-Start Patient Identity (`known_at_start`):** Each case declares which demographics (`name`, `age`, `sex_gender`, `race_ethnicity`, `chief_complaint`) are known at arrival vs. unknown (e.g., an unresponsive ED trauma arrival starts as `Unidentified Patient · Age Unknown · Sex Unknown` until discovered).
- **Channel flexibility:** The Left Panel message container is designed as a single reusable shell so future `voice` or `video` modes can swap into the header/input area without restructuring the page.
- **SVG Debriefs:** Upon case completion, display the deterministic two-panel SVG comparison (*Left:* Baseline / Normal / Initial Hunch vs. *Right:* Mechanism / Confirmed Cause) alongside the **Known vs. Untested** split.
- **Cloud & Local persistence:** Syncs `skills`, `concepts`, `term_mastery`, `scaffolding_override`, `pinned_quick_tools`, `custom_order_sets`, `pocket_glossary` (recently looked up terms), and `completed_cases` to Firestore (`playerProgress/{userId}`) when signed in with Google, with automatic local offline fallback (`localStorage`).
- **Top Bar Controls (Pocket Glossary Retired):** Top bar replaces the standalone **Pocket Glossary** button with **Rounds Map & Skill Tree**, **AI Settings** (BYOK Gemini/OpenAI or Offline Guide), **Save**, and **Sign in with Google** (or account avatar + Sign out). On mobile (`<= 900px`), AI Settings and Rounds Map appear as compact icon buttons; Google Sign-In/out and Save live inside the expandable case drawer.
- **3-Depth Term Hint Card & Click-Fade Underlines:** Every medical term stays clickable anywhere in the UI (`GlossaryTooltipPopover` via `popover="manual"`, portaled inside active `<dialog>` when open). The card bridges (1) instant offline plain-English + roots, (2) **Diagram & Ask Dr. Noor →** (opening the Debrief science lab focused on `concept_id`), and (3) external **"Learn more"** reference chips (Wikipedia, WebMD, Mayo Clinic, OpenEvidence, Grokipedia, MedlinePlus). Using a term in free text fades its dotted underline (`.glossary-term-btn--faded`) while keeping it clickable, and a compact **Recently Looked Up Terms** card sits inside **Rounds Map → Roots · Science**.

