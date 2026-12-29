const fs = require('node:fs'),
  path = require('node:path'),
  { execFileSync } = require('node:child_process'),
  assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
(async () => {
  const { build } = await import('vite'),
    react = (await import('@vitejs/plugin-react')).default;
  const { complete } = await import('./caseFixture.mjs');
  const root = fs.mkdtempSync(path.resolve('.creator-test-'));
  const id = 'pcp_008_example',
    d = complete(id);
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const f of ['src', 'exam-areas.json', 'firebase-applet-config.json', 'index.html'])
      fs.cpSync(f, path.join(root, f), { recursive: true });
    d.patient.name = d.contacts[0].name = 'Robin Example';
    d.delivery.shortLabel = 'Creator demo';
    d.contacts[0].greeting = 'A custom patient greeting.';
    d.delivery.staff.attending_chen.greeting = 'Custom teaching goal.';
    d.delivery.exam.finding = 'Example leg finding.';
    d.delivery.science[0].question = 'Which observation changed?';
    d.delivery.science[0].explanation = 'Custom tutor explanation.';
    fs.mkdirSync(path.join(root, 'case-drafts'));
    fs.writeFileSync(path.join(root, 'case-drafts', id + '.json'), JSON.stringify(d));
    execFileSync(process.execPath, [path.resolve('scripts/cases.mjs'), 'publish', id], { cwd: root });
    const out = await build({
      root,
      configFile: false,
      mode: 'adult',
      plugins: [react()],
      logLevel: 'error',
      build: { write: false },
    });
    const p = await b.newPage();
    p.setDefaultTimeout(12000);
    p.on('pageerror', (e) => console.error(e.message));
    await p.route('http://127.0.0.1:5188/**', (r) => {
      const f = new URL(r.request().url()).pathname.slice(1) || 'index.html';
      const part = out.output.find((i) => i.fileName === f);
      if (part)
        return r.fulfill({
          body: part.code ?? part.source,
          contentType: f.endsWith('js')
            ? 'application/javascript'
            : f.endsWith('css')
              ? 'text/css'
              : 'text/html',
        });
      if (
        f === 'adult.local/rig.glb' ||
        f === 'clinic/exam-light.glb' ||
        f === 'clinic/bedside-cabinet.glb'
      )
        return r.fulfill({ path: f.startsWith('clinic/') ? 'public/' + f : f });
      return r.fulfill({ status: 404 });
    });
    const c = (name) => p.getByRole('button', { name, exact: true }).first().click();
    await p.goto('http://127.0.0.1:5188/');
    await p.getByLabel('Switch clinical case').first().selectOption(id);
    await c('Enter 3D room');
    await c('Back to room');
    await p.locator('.clinic nav button:enabled').first().waitFor();
    for (const [role, line] of [
      ['Robin', d.contacts[0].greeting],
      ['Dr. Chen', d.delivery.staff.attending_chen.greeting],
      ['Dr. Noor', d.delivery.science[0].question],
    ]) {
      await c('Talk');
      await c(role);
      await p.waitForFunction((s) => document.body.innerText.includes(s), line);
      await c('Back to room');
    }
    await c('Examine');
    await c('Examine legs');
    await c('Inspect and record');
    assert.match(await p.locator('.exam-guide').innerText(), /Example leg finding/);
    console.log('PASS: local publish, selector, patient, attending, tutor and focused exam');
  } finally {
    await b.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
})();
