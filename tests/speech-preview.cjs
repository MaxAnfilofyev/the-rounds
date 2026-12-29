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
    await p.route('**/patientVoice.ts*', async (route) => {
      const response = await route.fetch();
      const source = await response.text();
      const body = source.replace(
        'return (t, pain = 0) => {',
        'return (t, pain = 0) => {level.current=window.strength??0;',
      );
      assert.notEqual(body, source);
      await route.fulfill({
        response,
        body: body.replace(/const round = .*?;/, 'const round=window.phase===0?1:0;'),
      });
    });
    await p.goto('http://127.0.0.1:5195/?voice=phonon');
    await p.getByLabel('Switch clinical case').first().selectOption('pcp_005_uti');
    await click('Enter 3D room');
    await click('Back to room');
    await p.locator('.clinic nav button:enabled').first().waitFor();
    await click('Views');
    await click('Face');
    await p.waitForTimeout(1600);
    for (const [i, x, t] of [
      [0, 0, 0],
      [1, 1, 0],
      [2, 1, Math.PI / 17],
      [3, 0.45, 0.1],
    ]) {
      await p.evaluate(
        ([x, t]) => {
          window.strength = x;
          window.phase = t;
        },
        [x, t],
      );
      await p.waitForTimeout(800);
      await p.screenshot({
        path: '../.roomtest/lip' + i + '.jpg',
        clip: { x: 402, y: 222, width: 296, height: 280 },
      });
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
