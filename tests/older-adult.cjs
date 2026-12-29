// Run with playwright-core available and the adult Vite server on port 5195.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1100, height: 740 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.audioStarts = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.audioStarts++;
        return start.apply(this, args);
      };
    });
    p.setDefaultTimeout(45000);
    const click = (name) => p.getByRole('button', { name, exact: true }).first().click();
    await p.addInitScript(() => {
      if (window === window.top && location.protocol.startsWith('http')) localStorage.clear();
    });
    for (const [id, patient, area] of [
      ['pcp_008_knee', 'Evelyn', 'knees'],
      ['pcp_009_wrist', 'Ruth', 'hands'],
    ]) {
      await p.goto('about:blank');
      await p.goto(process.env.HANNAH_URL || 'http://127.0.0.1:5195/?voice=phonon');
      await p.getByLabel('Switch clinical case').first().selectOption(id);
      await click('Enter 3D room');
      await click('Back to room');
      await p.locator('.clinic nav button:enabled').first().waitFor();
      await click('Views');
      await click('Face');
      await p.waitForTimeout(1400);
      if (process.env.PORTRAIT)
        await p.screenshot({
          path: '../.roomtest/' + patient + '.jpg',
          clip: { x: 332, y: 75, width: 436, height: 478 },
        });
      await click('Talk');
      await click(patient);
      await p.waitForFunction(() => window.audioStarts > 0);
      await click('Back to room');
      await click('Examine');
      await click('Examine ' + area);
      await click('Inspect and record');
      await click('Tools');
      await click('Thermometer');
      await click('Mouth');
      await click('Tablet');
      await click('Visit timeline');
      const findings = await p.locator('.clinic-menu').innerText();
      console.log(findings);
      assert.match(findings, area === 'hands' ? /Reduced light touch/ : /Crepitus/);
      await click('Back to tablet');
      await click('Treatment plan');
      await p
        .getByPlaceholder(/Write a possibility/)
        .fill(area === 'hands' ? 'Carpal tunnel syndrome' : 'Knee osteoarthritis');
      await click('Add');
      await p.locator('.pane-slot--notes input[type=checkbox]').first().check();
      await click('Finish Case & View Debrief');
      await p
        .getByText(/Diagnosis Aligned/)
        .first()
        .waitFor();
      console.log(patient, 'passed');
      assert.deepEqual(errors, []);
    }
  } finally {
    await b.close();
  }
})();
