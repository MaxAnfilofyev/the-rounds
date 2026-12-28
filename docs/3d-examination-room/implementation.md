# Building the first 3D visit

[Design and mockups](README.md) · Proposed implementation based on repository revision `955703f`

## Keep one clinical engine

Keep Vite, TypeScript and React. Add a lazy-loaded Three.js canvas behind the existing React controls. Mount it only for a supported case when the learner selects 3D. The canvas owns geometry, lighting, camera, animation and hit testing. React owns the active case, dialogue, evidence, time, learning and persistence. Switching views must keep the same visit.

The [case registry](../../src/data/caseRegistry.ts) already lists seven clinical cases. Start with [Maya's case](../../src/data/cases/pcp_002_strep.json), ID `pcp_002_strep`. The [family follow-up](../../src/components/FollowUp.tsx) is a separate communication exercise. Preserve its entry point and the other cases. Use stable IDs rather than case numbers, room labels or patient names for routing.

### Connect the room to existing actions

Use [App.tsx](../../src/App.tsx) as the initial integration point. Extract shared callbacks only as needed. The table describes proposed room events and existing entry points.

| Room event | Existing entry point | Contract |
| --- | --- | --- |
| Select a person or speak | `handleSelectCast`, `handleSendCastMessage` | Resolve the cast member from the active case. Preserve separate threads. |
| Pick up an instrument | `handleEquipOrRunItem` | Distinguish equipping an item from immediately running an order. |
| Inspect a region | `inspectArea`, [ExamView](../../src/components/ExamView.tsx) | Use the same area matcher and zoom view as the bedside panel. |
| Record an exam | `handlePerformAndRecordTool`, `handleSubmitRationale`, `commitToolFinding` | Respect skill gates, charge time once and update notes once. |
| Order a test | Existing [catalog](../../src/data/catalogItems.ts) and tool handler | Preserve Stage 1 **More Tests & Tools**, case-specific results and costs. |
| Finish the visit | `handleAttemptFinalize` | Preserve second opinions, missing checks and the existing debrief. |

Example flow for the neck exam

1. A mesh tap, toolbar selection or recognized phrase requests the neck view. Resolve the area against the active case.
2. Change the camera. Looking at the neck does not establish tenderness.
3. A palpation action reveals the case response. Keep throat inspection and neck palpation as separate observations.
4. Once both are complete, allow the learner to submit the existing combined gate. If explanation is required, wait for it.
5. After the engine commits the finding, update the room, notes, progress and timeline from the same result. Zooming or reopening the chart never repeats the charge.

Use a unique action ID per intentional attempt. Deduplicate retries, not deliberate repeat measurements. Record visit ID, case ID, simulated minute, action, target, outcome, finding reference, time cost and competency evidence. Record before and after values only when modeled. Ignore late media and dialogue responses for a different visit. Save clinical state independently of camera state.

### Case 2 test fixture

These values describe the current case data. Read them from the case at runtime. Keep them out of the learner's briefing and initial instrument textures.

| Gate | Cost in simulated minutes | Expected observation |
| --- | ---: | --- |
| `inspection_general` | 2 | Enlarged tonsils with white patches, midline uvula and tender anterior neck nodes |
| `vitals_temp` | 1 | 38.8 °C |
| `vitals_bp` | 2 | 106/68, pulse 104, respirations 18, oxygen saturation 99%, weight 36 kg |
| `stethoscope` | 2 | Clear lungs, regular heart rhythm |
| `rapid_strep` | 3 | Positive rapid antigen result after the test is ordered |

The budget is 20 simulated minutes. Do not charge for walking, camera changes, network delays or time spent reading. Preserve existing case rules when a requested action is repeated.

## Render a small room first

- Start with [Three.js WebGPURenderer](https://threejs.org/manual/en/webgpurenderer.html) and exercise its WebGL 2 fallback. Test both paths on real devices. If initialization fails, return to the same visit in 2D.
- Load GLB files with [GLTFLoader](https://threejs.org/docs/#examples/en/loaders/GLTFLoader). Use named anchors for seats, tool trays, camera targets and instrument displays. Use simple invisible hit shapes with [Raycaster](https://threejs.org/docs/#api/en/core/Raycaster). Keep case logic out of mesh names.
- Start with a stationary first-person view and selectable camera targets. Add bounded walking, mouse look, touch drag and tap-to-move as needed. Use simple room boundaries and furniture blockers. Defer a physics engine. Suspend movement while typing, dictating or reading.
- Keep controls in accessible HTML. Support keyboard focus, screen readers, reduced motion, captions, large touch targets and an exit from every close-up. Avoid requiring precise taps on small anatomy.
- Prefer baked lighting, shared materials, compressed textures and capped pixel density. Load detailed exam media on demand. Pause rendering when hidden and release GPU resources on unmount.

### Reuse before modeling

| Candidate | What to inspect |
| --- | --- |
| [Vinish hospital equipment](https://vinish.dev/free-3d-models/hospital-room) | Bed, lights, stands and monitors. Preserve CC BY 4.0 credits. Replace baked readings. |
| [Vinish hospital buildings](https://vinish.dev/free-3d-models/hospital-buildings) | Check for usable interiors before importing. Exterior buildings are outside the first milestone. |
| [Mint hospital collection](https://mint.gg/free-3d-models/collection/medical-and-hospital-models) | Evaluate the room interior and small instruments. Verify each selected file's license. |

Select compatible seated child and adult models before committing to a character pack. Check rig, scale, expressions, animation rights, mobile cost and redistribution terms. Record source URL, creator, license, attribution, modifications and file size for each asset. The concept art does not supply game-ready models.

Using Three.js keeps this view inside the existing app. [Unity Spark publishing limits](https://docs.unity.com/en-us/unity-spark/intro/limitations) make it more useful for exploring ideas than hosting this integrated release. Revisit the engine choice only if a measured limitation justifies it.

## Handle unexpected examinations

Extend the existing [area catalog](../../exam-areas.json), [image loader](../../src/lib/examViews.ts) and [Maya metadata](../../src/lib/mayaViews.ts). A description or caption alone does not establish that an image exists.

1. Normalize the request. Ask for clarification when the region or side matters. Check case-specific findings before applying any default.
2. Prefer an approved case asset. Then check cached media and an in-flight request for the same case, area, side, finding version and view. Keep the current browser cache as a starting point.
3. On a miss, request an illustration through the existing exam-image endpoint where enabled. Keep credentials server-side and send only validated fictional case context. Never forward raw dialogue or identifying information.
4. Label generated media. Keep the case authoritative for clinical findings, grading and chart entries. Never infer palpation, pain or breath sounds from a picture. If generation fails, retain the description and offer retry. If the case lacks a finding, say so instead of inventing a normal result.
5. Check both [Express](../../server.js) and [Worker](../../worker.js) deployments for equivalent authentication, rate limits and response handling. A static preview alone cannot verify server-backed features.

## Delivery and verification

| Milestone | Exit test |
| --- | --- |
| Room prototype | A learner can enter, select Maya or Raj separately, reach the tray and return to 2D without losing the visit. |
| Clinical interaction | Complete the throat and neck exam in either order. Verify one combined charge, correct evidence and no early tenderness disclosure. |
| Complete encounter | Interview both people, measure temperature, order the swab, explain the plan, finalize and review feedback. Compare the same sequence in 2D and 3D. |
| Resilience | Test a narrow phone, keyboard only, forced WebGL 2, unavailable GPU, failed image request, slow network, case switch and reload. No stale patient data or duplicate findings. |
| Release | Verify all seven case selectors, follow-up, saved progress, tutor, Stage 1 tests and existing 2D mode. Roll back by disabling the 3D entry point. |

Initial targets for measurement are under 10 MB of additional compressed 3D downloads on first entry, under 150,000 visible triangles, 30 fps on a representative phone and 60 fps on desktop. Record device, browser, renderer, cold-load time and frame times. These are targets, not benchmarks.

Before adding a corridor or a second 3D case, watch a learner try the visit without coaching. Can they find the penlight, distinguish a visible clue from a reported symptom, explain the test result and show what they learned? If navigation gets in the way, simplify the room first.

## Run the first playable room

Select Case 2, then choose **Enter 3D room** in the briefing or **3D room** during a visit. Drag in Room view, use WASD, or choose a camera under **Views**. Select Maya, Raj, or the instruments directly. **Show targets** and the bottom menus provide alternatives. Use **Examine** to inspect the throat and palpate the neck in either order. Record the combined finding once. The timer opens a list of recorded findings. Open **Tablet** to enter a diagnosis and plan, then finish the visit. **2D visit** keeps the same chart.

The React app owns the encounter. The lazy-loaded scene in `src/clinic` sends actions to the existing cast, exam, and catalog handlers. It renders on demand. The room uses standard Three.js geometry and glTF with no custom renderer dependency. The characters and built-in furniture are stylized local geometry. The [Vinish hospital room pack](https://vinish.dev/free-3d-models/hospital-room) supplies two unmodified files under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The bedside cabinet is 654,524 bytes and the examination light is 721,292 bytes. See `public/clinic` for attribution and license details.

### Browser checks

Use Node, npm, and installed Google Chrome. Run `npm ci` in a fresh checkout, then `npm run dev -- --host 127.0.0.1 --port 5186 --strictPort`. In a second terminal, run `node tests/room.cjs`. Set `ROOM_URL` to a different local origin with a trailing slash if needed.

The test uses fresh browser profiles and simulates an unavailable image service. It checks graphics failure, default rendering, forced WebGL2 at phone width, both exam orders, the six-minute temperature/exam/swab sequence, the 2D handoff, debrief, and the next case. Test live conversations and generated photos separately with an authenticated backend. Phone emulation does not measure physical device performance.
