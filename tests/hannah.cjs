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
    const position = async (name) => {
      await click('Examine');
      await click(/^Position/);
      await click(name);
      await p.waitForTimeout(1100);
    };
    const tool = async (name) => {
      await click(['Thermometer', 'BP cuff', 'Stethoscope'].includes(name) ? 'Tools' : 'Examine');
      await click(name);
      await p.waitForTimeout(1000);
    };
    await p.goto(process.env.HANNAH_URL || 'http://127.0.0.1:5195/?voice=phonon');
    await p.getByLabel('Switch clinical case').first().selectOption('pcp_005_uti');
    await click('Enter 3D room');
    await click('Back to room');
    await p.locator('.clinic nav button:enabled').first().waitFor();
    await p.mouse.move(500, 300);
    await p.mouse.down();
    await p.mouse.move(740, 300, { steps: 8 });
    await p.mouse.up();
    await p.mouse.wheel(0, -220);
    await position('Stand');
    await position('Sit');
    await tool('Palpate abdomen');
    await p.mouse.click(550, 401);
    await p
      .getByText(/Mild suprapubic tenderness/)
      .first()
      .waitFor();
    await p.waitForFunction(() => window.audioStarts > 0);
    await click('Talk');
    await click('Hannah');
    await p.locator('textarea:visible,input:visible').first().fill('Please lie on your stomach.');
    await click('Send');
    await click('Back to room');
    await click('Examine');
    await p.getByRole('button', { name: /Position · Lie on stomach/ }).waitFor();
    const previous = await p.evaluate(() => window.audioStarts);
    await click('Talk');
    await click('Hannah');
    await p.waitForTimeout(1200);
    assert.equal(await p.evaluate(() => window.audioStarts), previous, 'Chat replayed on open');
    await click('Replay');
    await p.waitForFunction((n) => window.audioStarts > n, previous);
    await click('Back to room');
    await tool('Check flanks');
    await click('Left flank');
    await click('Right flank');
    for (const [request, expected] of [
      ['Please roll onto your left side', 'Lie on left side'],
      ['Turn onto your right side', 'Lie on right side'],
      ['Raise your arms please', 'Lower arms'],
    ]) {
      await click('Talk');
      await click('Hannah');
      await p.locator('textarea:visible,input:visible').first().fill(request);
      await click('Send');
      await click('Back to room');
      await click('Examine');
      if (expected === 'Lower arms') {
        await click(/^Position/);
        await click(expected);
      } else {
        assert.match(
          await p.getByRole('button', { name: /^Position/ }).innerText(),
          new RegExp(expected),
        );
        await click('Examine');
      }
    }
    await position('Lie on back');
    await tool('Thermometer');
    await click('Mouth');
    await click('Mouth');
    await tool('BP cuff');
    await click('Right arm');
    await tool('Stethoscope');
    for (const site of ['Left lung', 'Right lung', 'Heart']) await click(site);
    await click('Tablet');
    await click('Visit timeline');
    const chart = await p.locator('.clinic-menu').innerText();
    assert.match(chart, /37\.2/);
    assert.match(chart, /112\/70/);
    assert.match(chart, /no costovertebral/i);
    assert.match(chart, /clear bilaterally/);
    assert.equal((chart.match(/min ·/g) || []).length, 7);
    assert.match(chart, /7\/20/);
    await p.setViewportSize({ width: 390, height: 844 });
    await position('Stand');
    await tool('Thermometer');
    await click('Mouth');
    assert.deepEqual(errors, []);
    console.log(
      'PASS: Hannah, audio playback, four poses, site-specific chart entries, repeated measurement and mobile controls',
    );
  } finally {
    await b.close();
  }
})();
