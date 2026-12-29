import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { blank, sections, supported, effects } from './case-template.mjs';
const dir = 'src/data/cases',
  drafts = 'case-drafts',
  catalogFile = 'exam-areas.json';
const original = new Set([
  'pcp_001_otitis',
  'pcp_002_strep',
  'pcp_003_asthma',
  'pcp_004_cellulitis',
  'pcp_005_uti',
  'pcp_006_conjunctivitis',
  'pcp_007_pneumonia',
]);
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const json = (d) => JSON.stringify(d, null, 2) + '\n';
const ids = () =>
  fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5));
const text = (v) => typeof v === 'string' && v.trim() && !/\b(todo|tbd|fixme|placeholder)\b/i.test(v);
function checkCare(d, require) {
  const c = d.care;
  if (c && Object.hasOwn(c,'deferred')) {
    require(text(c.deferred) && Object.keys(c).length === 1, 'care.deferred needs a reason and no intervention fields');
    return;
  }
  require(effects.includes(c?.effect), 'Choose a supported care.effect or explain care.deferred');
  for (const k of ['label','action','intro','during','response','recheck'])
    require(text(c?.[k]), 'Write care.' + k);
  require(Number.isSafeInteger(c?.minutes) && c.minutes > 0, 'care.minutes must be positive whole minutes');
  if (c?.pain !== undefined)
    require(Number.isInteger(c.pain) && c.pain >= 0 && c.pain <= 10, 'care.pain must be 0 to 10');
  if (c?.rx !== undefined)
    require(d.rx_options?.some(r=>r.id===c.rx && r.appropriate), 'care.rx must reference an appropriate plan');
  if (c?.effect === 'inhaler')
    require(d.case_id==='pcp_003_asthma' && c.rx==='rx_albuterol' && c.minutes===15,
      'The inhaler response is specific to Dana. Define a reviewed response for this case.');
}
function checkAppearance(d, require) {
  require(text(d.appearance?.review), 'appearance.review needs a case-specific explanation');
  require(Array.isArray(d.appearance?.signs) && d.appearance.signs.length > 0, 'Specify appearance.signs or normal');
  const signs = d.appearance?.signs;
  if (Array.isArray(signs)) {
    require(signs.every(s => supported.includes(s)), 'Unknown appearance sign. Add a 3D renderer or use: ' + supported.join(', '));
    require(new Set(signs).size === signs.length, 'Duplicate appearance sign');
    require(!signs.includes('normal') || signs.length === 1, 'Normal appearance cannot include other signs');
  }
}
export function validate(d, id, others, catalog, ready = true) {
  const errors = [];
  const require = (ok, msg) => {
    if (!ok) errors.push(msg);
  };
  checkAppearance(d, require);
  checkCare(d, require);
  const expected = blank(id);
  if (d.care?.deferred) expected.care = {deferred:''};
  if (d.delivery?.companion === false)
    expected.contacts = expected.contacts.filter((c) => c.id !== 'mom_elena');
  function walk(v, example, path) {
    if (Array.isArray(example)) {
      if (!Array.isArray(v)) {
        errors.push(path + ' must be a list');
        return;
      }
      if (!example.length) return;
      require(v.length >= example.length, path + ' needs ' + example.length + ' or more entries');
      v.forEach((item, i) => {
        const shape =
          path === 'contacts' ? expected.contacts.find((c) => c.id === item?.id) : example[0];
        if (shape === undefined) errors.push(path + ' unknown role ' + item?.id);
        else walk(item, shape, path + '[' + (item?.id || item?.tool_id || i) + ']');
      });
      return;
    }
    if (example === null) return;
    if (typeof example === 'object') {
      if (!v || typeof v !== 'object' || Array.isArray(v)) {
        errors.push(path + ' needs an object');
        return;
      }
      for (const [k, val] of Object.entries(example)) walk(v[k], val, path ? path + '.' + k : k);
    } else if (typeof example === 'string') require(text(v), path + ' needs case-specific text');
    else require(typeof v === typeof example, path + ' must be ' + typeof example);
  }
  walk(d, expected, '');
  require(d.case_id === id, 'case_id must match filename');
  const p = d.patient || {},
    a = d.delivery;
  if (!a || !Array.isArray(d.contacts) || !Array.isArray(d.tool_mastery_gates)) return errors;
  require(Number.isInteger(p.age) && p.age >= 0 && p.age < 130, 'patient.age');
  require(p.pain_level >= 0 && p.pain_level <= 10, 'patient.pain_level');
  require(d.budget?.time_minutes > 0, 'budget.time_minutes');
  const unique = (rows, key) =>
    require(new Set(rows.map((r) => r[key])).size === rows.length, 'Duplicate ' + key);
  unique(d.contacts, 'id');
  unique(d.tool_mastery_gates, 'tool_id');
  for (const role of expected.contacts) {
    const c = d.contacts.find((x) => x.id === role.id);
    require(c, 'Missing role ' + role.id);
    if (c) require(c.availability === role.availability, 'Review availability for ' + role.id);
  }
  require(d.contacts.find((c) => c.id === 'patient_leo')?.name ===
    p.name, 'Patient contact name differs from patient.name');
  require(a.science?.map((t) => t.domain).join() ===
    expected.delivery.science
      .map((t) => t.domain)
      .join(), 'Noor needs physics, anatomy, biology and chemistry in order');
  const catalogIds = new Set(
    Array.from(
      fs.readFileSync('src/data/catalogItems.ts', 'utf8').matchAll(/^\s+id:\s*['"]([^'"]+)['"]/gm),
      (m) => m[1],
    ),
  );
  for (const k of d.catalog_available || []) {
    require(catalogIds.has(k), 'Unknown catalog item ' + k);
    require(d.tool_mastery_gates.some((g) => g.tool_id === k) ||
      Object.hasOwn(a.orders || {}, k) ||
      d.rx_options?.some((r) => r.id === k), 'No result, plan or exam for ' + k);
  }
  for (const g of d.tool_mastery_gates) {
    require(d.catalog_available?.includes(g.tool_id), 'Missing catalog entry ' + g.tool_id);
    require(['normal', 'abnormal', 'info'].includes(g.status), 'Invalid status for ' + g.tool_id);
  }
  require(d.stage >= 1 && d.stage <= 4 && Number.isInteger(d.stage), 'Invalid stage');
  require(a.steps?.length === 3, 'Write exactly three practice steps');
  require(d.socratic_hints?.length >= 5, 'Write five progressive attending hints');
  for (const r of d.contacts) if (r.suggested_prompts) unique(r.suggested_prompts, 'id');
  const recordings = d.sensory_media?.auscultation_audio;
  require(recordings?.lungs?.baseline_comparison === 'synth:vesicular_baseline' &&
    recordings?.heart?.baseline_comparison === 'synth:heart_85bpm_baseline',
    'Use playable normal lung and heart comparisons from the case template');
  require(['text', 'synth:vesicular_normal', 'synth:wheeze', 'synth:crackles_right_base'].includes(
    recordings?.lungs?.file,
  ), 'Use supported lung audio or text');
  require(['text', 'synth:heart_' + parseInt(p.vitals?.hr, 10) + 'bpm'].includes(
    recordings?.heart?.file,
  ), 'Match heart audio to pulse or use text');
  require(/^\d{2,3}\b/.test(p.vitals?.hr), 'Write HR as a number followed by bpm');
  const tools = new Set(d.tool_mastery_gates.map((g) => g.tool_id));
  for (const t of [
    ...expected.suggested_starter_tray,
    d.second_opinion_nudge?.trigger_if_missed_tool,
    d.second_opinion_nudge?.secondary_missed_tool,
  ])
    require(tools.has(t), 'Missing exam gate ' + t);
  for (const gate of d.tool_mastery_gates) {
    require(gate.time_cost_minutes >= 0, 'Invalid duration for ' + gate.tool_id);
    for (const key of gate.vital_keys || []) require(p.vitals?.[key], 'Unknown vital ' + key);
    if (gate.tool_id === 'vitals_temp' || gate.tool_id === 'vitals_bp') {
      const key = gate.tool_id === 'vitals_temp' ? 'temp' : 'bp';
      require(gate.vital_keys?.includes(key) &&
        gate.finding_summary?.includes(p.vitals?.[key]?.split(' ')[0]), 'Reconcile ' +
        key +
        ' with ' +
        gate.tool_id);
    }
  }
  for (const area of [a.exam?.area, ...Object.keys(a.exam?.otherAreas || {})])
    require(Object.hasOwn(catalog.areas, area), 'Unknown body area ' + area);
  for (const [k, v] of Object.entries(a.exam?.otherAreas || {}))
    require(text(v), 'Missing finding for ' + k);
  for (const [k, v] of Object.entries(a.orders || {})) {
    require(text(v.summary) &&
      text(v.detail) &&
      ['info', 'normal', 'abnormal'].includes(v.status), 'Incomplete order ' + k);
    require(d.catalog_available?.includes(k), 'Add ' + k + ' to catalog_available');
  }
  for (const k of [
    ...(d.suggested_starter_tray || []),
    ...(d.order_sets || []).flatMap((o) => o.includes),
  ])
    require(d.catalog_available?.includes(k), 'Unavailable starter or bundle item ' + k);
  require(d.rx_options?.some((r) => r.appropriate), 'Mark at least one appropriate plan option');
  require(d.soap_ground_truth?.optimal_next_test_options?.includes(
    d.soap_ground_truth?.optimal_next_test,
  ), 'Missing correct next-test option');
  const asset = d.sensory_media?.patient_visual;
  if (asset)
    require(/^\/media\/[\w.-]+$/.test(asset) &&
      fs.existsSync('public' + asset), 'Missing local patient visual ' + asset);
  const strings = [];
  function collect(v, path) {
    if (typeof v === 'string') strings.push([path, v]);
    else if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v)) collect(x, path + '.' + k);
  }
  collect(d, 'case');
  for (const other of others) {
    if (other.case_id === id) continue;
    const stale = other.patient.name.split(' ')[0];
    if (stale !== p.name?.split(' ')[0]) {
      const hit = strings.find(([, s]) => s.split(/[^A-Za-z]+/).includes(stale));
      if (hit) errors.push(hit[0] + ' mentions ' + stale + ' from ' + other.case_id);
    }
    const sources = [
      other.contacts[0]?.greeting,
      other.patient.chief_complaint,
      other.svg_debrief?.caption,
      ...other.tool_mastery_gates
        .filter((g) => g.tool_id === 'inspection_general')
        .flatMap((g) => [g.finding_summary, g.finding_detail]),
      ...other.contacts
        .filter((c) => ['patient_leo', 'mom_elena'].includes(c.id))
        .flatMap((c) => [
          c.persona_prompt,
          c.fallback_reply,
          ...(c.suggested_prompts || []).map((q) => q.response),
        ]),
      ...(other.delivery?.science ?? []).map((t) => t.explanation),
      other.delivery?.exam?.finding,
    ];
    for (const [path, value] of strings)
      if (value.length > 35 && sources.includes(value))
        errors.push(path + ' duplicates ' + other.case_id);
  }
  if (ready)
    for (const k of Object.keys(sections))
      require(a.review?.[k] === true, 'Review ' + k + ' — ' + sections[k]);
  return [...new Set(errors)];
}
export function main([cmd = 'help', id]) {
  const catalog = read(catalogFile),
    keys = ids(),
    cases = keys.map((i) => read(dir + '/' + i + '.json'));
  const check = (d, key, live) => {
    const errors = validate(d, key, cases, catalog);
    if (!/^pcp_\d{3}_[a-z][a-z0-9_]*$/.test(key))
      errors.push('Use a stable case ID such as pcp_008_example');
    const a = d.delivery?.exam;
    if (live && a) {
      const wanted = { ...a.otherAreas, [a.area]: a.finding };
      if (
        catalog.patients[key] !== a.patientDescription ||
        Object.keys({ ...wanted, ...catalog.overrides[key] }).some(
          (k) => wanted[k] !== catalog.overrides[key]?.[k],
        )
      )
        errors.push('Sync exam-areas.json with delivery.exam');
    }
    if (errors.length)
      throw Error(key + ' — ' + errors.length + ' items\n' + errors.map((x) => '  • ' + x).join('\n'));
  };
  if (cmd === 'check' && !id) {
    keys.forEach((k, i) => {
      if (cases[i].case_id !== k) throw Error('Case ID must match ' + k);
      checkCare(cases[i], (ok, message) => { if (!ok) throw Error(k + ": " + message); });
      checkAppearance(cases[i], (ok, message) => { if (!ok) throw Error(k + ': ' + message); });
      if (!original.has(k) || cases[i].delivery) check(cases[i], k, true);
    });
    console.log('Case checks passed. Original cases without delivery metadata are audited separately.');
    return;
  }
  if (cmd === 'audit') {
    for (const c of cases) {
      if (c.delivery) {
        check(c, c.case_id, true);
        continue;
      }
      const flags = ['Legacy case. Review ' + Object.keys(sections).join(', ')];
      for (const g of c.tool_mastery_gates) {
        if (
          g.tool_id === 'inspection_general' &&
          cases.some(
            (o) =>
              o !== c &&
              o.tool_mastery_gates.some(
                (t) => t.tool_id === g.tool_id && t.finding_summary === g.finding_summary,
              ),
          )
        )
          flags.push('Shared exam summary');
        if (
          g.tool_id === 'vitals_temp' &&
          !g.finding_summary.includes(c.patient.vitals.temp.split(' ')[0])
        )
          flags.push('Temperature mismatch');
      }
      console.log(c.case_id, flags.join(' | '));
    }
    return;
  }
  if (cmd === 'help') {
    console.log(
      'npm run case -- new pcp_008_example | check [id] | audit | publish <id>\nSee docs/CASE_AUTHORING.md',
    );
    return;
  }
  if (!['new', 'check', 'publish'].includes(cmd))
    throw Error('Use npm run case -- new <id>, check [id], audit or publish <id>');
  if (!/^pcp_\d{3}_[a-z][a-z0-9_]*$/.test(id)) throw Error('Use an ID such as pcp_008_example');
  const draft = drafts + '/' + id + '.json',
    dest = dir + '/' + id + '.json';
  if (cmd === 'new') {
    if (fs.existsSync(dest)) throw Error('Already published');
    fs.mkdirSync(drafts, { recursive: true });
    fs.writeFileSync(draft, json(blank(id)), { flag: 'wx' });
    console.log('Edit ' + draft + ' and follow docs/CASE_AUTHORING.md');
    for (const [key, hint] of Object.entries(sections)) console.log(' • ' + key + ' — ' + hint);
    console.log('Run npm run case -- check ' + id);
    return;
  }
  if (cmd === 'check' && fs.existsSync(dest)) {
    check(read(dest), id, true);
    console.log('Published case passed');
    return;
  }
  const d = read(draft);
  check(d, id, false);
  if (cmd === 'check') {
    console.log('Ready for publication');
    return;
  }
  if (fs.existsSync(dest) || Object.hasOwn(catalog.patients, id) || Object.hasOwn(catalog.overrides, id))
    throw Error('Case or exam data already exists. Refusing to overwrite.');
  const a = d.delivery.exam;
  catalog.patients[id] = a.patientDescription;
  catalog.overrides[id] = { ...a.otherAreas, [a.area]: a.finding };
  fs.writeFileSync(dest, json(d), { flag: 'wx' });
  fs.writeFileSync(catalogFile, json(catalog));
  console.log('Added ' + dest + ' to the game. Run npm run build and test locally before deployment.');
}
if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
