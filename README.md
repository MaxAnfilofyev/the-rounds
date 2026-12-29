# The Rounds

*From bedside observation to clinical judgment.*

**The Rounds** is a Calm Botanical Print-Journal clinical bedside simulation built with React, TypeScript, Vite, Firebase Auth/Firestore, and Cloudflare Workers. Learners interview patients and caregivers, perform physical exams with realistic patient-grounded photography and synthesized auscultation audio, record structured SOAP notes, and debrief with a Socratic attending and scientific cutaway diagrams.

> For full product vision, pedagogical design, and clinical curriculum details, see the **[Product Requirements Document (PRD.md)](./PRD.md)**.

---

## Live Deployment

- **Production URL:** https://the-rounds.maksimint.workers.dev
- **Runtime:** Cloudflare Workers (`worker.js`) + Workers Static Assets (`dist/`) + Cloudflare KV (`EXAM_IMAGES`)

---

## Playable Case Library (7 Cases)

| # | Case ID | Room | Patient | Chief Complaint & Clinical Focus |
|---|---------|------|---------|----------------------------------|
| 1 | `pcp_001_otitis` | Room 2 | Leo Alvarez (7y) | **Ear Pain** — Acute Otitis Media; bilateral otoscope comparison, vital signs, and antibiotic stewardship |
| 2 | `pcp_002_strep` | Room 3 | Maya Patel (11y) | **Sore Throat** — Group A Strep Pharyngitis; Centor criteria, tonsillar exudates, cervical node palpation, rapid strep |
| 3 | `pcp_003_asthma` | Room 4 | Devon Brooks (9y) | **Wheezing & Tight Chest** — Acute Asthma Exacerbation; expiratory wheezes, SpO2 94%, albuterol + oral steroid |
| 4 | `pcp_004_cellulitis` | Room 5 | Rosa Delgado (54y) | **Red, Swollen Shin** — Non-Purulent Cellulitis; spreading lower-leg erythema, border marking, ruling out DVT |
| 5 | `pcp_005_uti` | Room 6 | Hannah Kim (24y) | **Burning & Urgency** — Acute Uncomplicated Cystitis; lower vs. upper UTI differentiation, urinalysis, nitrofurantoin |
| 6 | `pcp_006_conjunctivitis` | Room 7 | Owen Gallagher (6y) | **Pink, Crusty Eye** — Acute Bacterial Conjunctivitis; mucopurulent crusting, corneal/orbital red-flag screening |
| 7 | `pcp_007_pneumonia` | Room 8 | Arthur Okafor (62y) | **Persistent Cough & Fever** — Community-Acquired Pneumonia; focal RLL crackles, CURB-65 outpatient triage, CAP regimen |

---

## Key Features

- **Realistic Patient-Grounded Clinical Photography:** Every patient has a realistic bedside reference photograph. Focused visual inspections (tonsils & uvula, neck nodes, eyes, legs, skin, hands, feet, arms, abdomen, nose, outer ear) are generated on demand via Gemini/OpenAI image APIs **grounded to the patient's bedside photo** for visual consistency.
- **Generate Once, Share Across Accounts:** Generated exam photos are saved persistently in Cloudflare KV (`EXAM_IMAGES`, keyed globally by `exam-v3:<caseId>:<area>`) and cached in the browser Cache API, so no image is regenerated once created and all accounts share the same clinical photo library.
- **Multi-Contact `Comms & People` Panel:** Live `in_person` patient & caregiver interviews, async clinic pharmacist consults, off-shift nurse triage notes, and voice dictation support.
- **Interactive Glossary & Term Explainer:** Highlight any medical term anywhere in the app to get an AI-powered plain-English explanation and Greek/Latin root breakdown (`/api/define-term`) logged to your Pocket Glossary.
- **Socratic Science Tutor & Cutaway Debrief:** Chart-anchored attending mentor, SOAP Note with ruled-out differentials, non-blocking Second-Opinion Safety Net, and two-panel physiological cutaway debriefs.
- **Cloud-Synced Progress:** Google Sign-In via Firebase Auth with per-user progress persistence in Cloud Firestore (`the-rounds-db`).

---

## Architecture Overview

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend | React 19, TypeScript, Vite 8 | SPA UI, Web Audio auscultation, local browser cache (`rounds-exams-v3`) |
| Edge API & Hosting | Cloudflare Workers (`worker.js`), `wrangler.jsonc` | Serves static `dist/` assets + `/api/exam-image`, `/api/define-term`, `/api/admin/ai-config`, `/api/health` |
| Persistent Image Cache | Cloudflare KV (`EXAM_IMAGES`) | Cross-account persistent storage for generated clinical photos & encrypted-at-rest AI settings |
| Auth & Progress | Firebase Auth (Google) & Cloud Firestore | User identity, saved mastery gates, completed cases, and pocket glossary |
| Local / Node Server | Express (`server.js` + `exam-images.js`) | Optional standalone Node.js backend with local `.exam-image-cache/` disk caching |

---

## Local Development

```bash
npm install
npm run dev
```

To build for production:

```bash
npm run build
```

## Deploying to Cloudflare Workers

```bash
npm run build
npx wrangler deploy
```

Make sure `wrangler.jsonc` points to your `EXAM_IMAGES` KV namespace ID and that your deployment domain is listed in Firebase Auth's **Authorized domains**.

## Create a case

Run `npm run case -- new pcp_008_example` to generate a blank draft. Follow the [case creator guide](docs/CASE_AUTHORING.md) to write role prompts, examinations, orders, scoring and debriefs. Run `npm run case -- audit` to inspect older cases.
