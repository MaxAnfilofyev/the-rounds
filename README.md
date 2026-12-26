# The Rounds

*From bedside observation to clinical judgment.*

A Calm Botanical Print-Journal clinical bedside simulation built with React, TypeScript, and Vite.

## Implemented in v0.1

- **Case #1 (`pcp_001_otitis`) in `fresh_intake` mode**: Blank 6-vital sheet, unlabelled bedside patient illustration, unlabelled Left vs. Right otoscope overlays, Web Audio auscultation with normal baseline toggle, and open-ended wild goose chase checks against a soft 20-minute visit budget.
- **Multi-Contact `Comms & People` Tab**: Live `in_person` chat (Leo Alvarez & Elena Alvarez), async `text_page` clinic pharmacist consult (Samir Patel, PharmD), and off-shift `notes_only` static triage handoff (Chloe Vance, RN).
- **Decay-Aware `player_state` (`localStorage`)**: Tracks Level 1–3 mastery gates, stability windows, refresher flags, pinned quick tools, and an auto-logged Pocket Glossary of clickable Greek/Latin root terms.
- **Socratic Attending & Two-Panel SVG Debrief**: Chart-anchored mentor (`Dr. Maya Lin`), SOAP Note with Tombstone ruled-out differentials, non-blocking Second-Opinion Safety Net, and deterministic anti-clipping two-panel physiological SVG debrief.

## Local Development

```bash
npm install
npm run dev
```

## Cloudflare Pages Deployment

- **Framework preset:** `Vite`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
