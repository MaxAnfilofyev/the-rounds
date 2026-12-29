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
    p.setDefaultTimeout(15000);
    const click = (name) => p.getByRole('button', { name, exact: true }).first().click();
    await p.goto('http://127.0.0.1:5195/?voice=phonon');
    const other = process.env.EXAM_CASE;
    if (other) await p.getByLabel('Switch clinical case').first().selectOption(other);
    await p.getByLabel('Switch clinical case').first().selectOption('pcp_005_uti');
    await click('Enter 3D room');
    await click('Back to room');
    await p.locator('.clinic nav button:enabled').first().waitFor();
    const canvas = p.locator('.clinic-stage canvas');
    assert.equal(await p.locator('.room-workspace canvas').count(), 0);
    await click('Tablet');
    await click('Urinary anatomy');
    await p.locator('.room-workspace canvas').waitFor();
    for (const topic of ['Kidneys', 'Ureters', 'Bladder', 'Urethra', 'Infection spread', 'Discomfort']) {
      await p.locator('.room-workspace').getByRole('button', { name: topic, exact: true }).click();
      await p.locator('.room-workspace [aria-pressed=true]').filter({ hasText: topic }).waitFor();
    }
    await p.waitForTimeout(900);
    await p.locator('.room-workspace canvas').waitFor();
    await p.keyboard.press('Escape');
    await p.locator('.room-workspace canvas').waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
    console.log('PASS anatomy');
  } finally {
    await b.close();
  }
})();
