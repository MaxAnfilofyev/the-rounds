import { complete } from './caseFixture.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blank } from '../scripts/case-template.mjs';
import { validate } from '../scripts/cases.mjs';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';

const id = 'pcp_008_example';
const catalog = JSON.parse(fs.readFileSync('exam-areas.json'));
const legacy = JSON.parse(fs.readFileSync('src/data/cases/pcp_001_otitis.json'));
const check = (d) => validate(d, id, [legacy], catalog);
test('blank draft contains no example patient facts and cannot publish', () => {
  const d = blank(id);
  assert.equal(d.patient.name, '');
  assert.equal(d.contacts[0].greeting, '');
  assert.ok(check(d).length > 20);
});
test('reports missing roles, stale facts, bad tools and missing reviews', () => {
  const d = complete(id);
  assert.deepEqual(check(d), []);
  d.delivery.science.pop();
  d.delivery.review.chen = false;
  d.contacts.pop();
  d.delivery.staff.ma_jordan.fallback = 'Ask Leah about this.';
  d.patient.vitals.temp = '35 °C';
  d.delivery.exam.area = 'bogus';
  d.second_opinion_nudge.trigger_if_missed_tool = 'unknown';
  const report = check(d).join(' ');
  for (const part of ['Noor', 'rn_chloe', 'Leah', 'temp', 'bogus', 'unknown', 'chen'])
    assert.ok(report.includes(part), part);
});
test('draft stays private, publish registers the exam, re-publish cannot overwrite', () => {
  const cwd = fs.mkdtempSync(join(tmpdir(), 'rounds-test-'));
  const run = (...args) =>
    execFileSync(process.execPath, [resolve('scripts/cases.mjs'), ...args], { cwd, stdio: 'pipe' });
  try {
    fs.mkdirSync(join(cwd, 'src/data/cases'), { recursive: true });
    for (const file of ['exam-areas.json', 'src/data/catalogItems.ts'])
      fs.copyFileSync(file, join(cwd, file));
    run('new', id);
    assert.throws(() => run('new', id));
    assert.throws(() => run('publish', id));
    assert.deepEqual(fs.readdirSync(join(cwd, 'src/data/cases')), []);
    const d = complete(id);
    d.delivery.companion = false;
    d.contacts.splice(1, 1);
    fs.writeFileSync(join(cwd, 'case-drafts/' + id + '.json'), JSON.stringify(d));
    run('check', id);
    run('publish', id);
    run('check');
    assert.equal(
      JSON.parse(fs.readFileSync(join(cwd, 'exam-areas.json'))).overrides[id].legs,
      d.delivery.exam.finding,
    );
    assert.throws(() => run('publish', id));
    const live = join(cwd, 'src/data/cases/' + id + '.json');
    d.delivery.review.noor = false;
    fs.writeFileSync(live, JSON.stringify(d));
    assert.throws(() => run('check'));
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});

test('shared patient profiles agree with the interview and exam image prompts', () => {
  for (const [key, description] of Object.entries(catalog.patients)) {
    if (!/^pcp_00[1-7]_/.test(key)) continue;
    const d = JSON.parse(fs.readFileSync('src/data/cases/' + key + '.json'));
    const p = d.patient;
    assert.ok(p.age >= 18 && p.age < 30, key);
    assert.equal(p.pronouns, 'she/her');
    assert.equal(description, p.age + '-year-old woman');
    assert.equal(d.contacts[0].name, p.name);
    assert.equal(d.contacts[0].role, 'Patient (Age ' + p.age + ')');
    assert.equal(d.sensory_media.patient_visual, '/media/pcp-005-bedside-patient.jpg');
    assert.doesNotMatch(JSON.stringify(d), /\b(Leo|Owen|Arthur|Devon|pediatric|boy|girl|mg\/kg)\b/i);
  }
});

test('every new case must specify supported body signs or an explicit normal exam', () => {
  const d = complete(id);
  for (const signs of [[], ['unknown'], ['normal', 'flushed'], ['flushed','flushed']]) {
    d.appearance.signs = signs;
    assert.match(check(d).join(' '), /appearance/i);
  }
  d.appearance.signs = ['flushed', 'fatigue'];
  assert.deepEqual(check(d), []);
  d.appearance.review = '';
  assert.match(check(d).join(' '), /appearance.review/);
  delete d.appearance;
  assert.match(check(d).join(' '), /appearance/);
});

test('bedside care requires a reviewed response or explicit deferral', () => {
  const d = complete(id);
  const valid = { effect:'observe', label:'Rest', action:'Rest now', intro:'Check comfort',
    minutes:5, during:'I will sit.', response:'I feel the same.', recheck:'Check again.' };
  d.care = valid;
  assert.deepEqual(check(d), []);
  for (const bad of [undefined, {deferred:''}, {...valid,deferred:'later'}, {...valid,effect:'unknown'},
    {...valid,effect:'inhaler'}, {...valid,pain:12}, {...valid,minutes:0}, {...valid,rx:'unknown'}, {...valid,response:''}]) {
    d.care=bad;
    assert.match(check(d).join(' '), /care|inhaler/i);
  }
});
