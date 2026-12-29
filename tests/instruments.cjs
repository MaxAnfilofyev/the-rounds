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
    p.on('pageerror', (e) => console.log(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 230));
    });
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.audioStarts = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.audioStarts++;
        return start.apply(this, args);
      };
    });
    p.setDefaultTimeout(30000);
    const click = (name) => p.getByRole('button', { name, exact: true }).first().click();
    await p.goto(process.env.HANNAH_URL || 'http://127.0.0.1:5195/?voice=phonon');
    await p.getByLabel('Switch clinical case').first().selectOption('pcp_005_uti');
    await click('Enter 3D room');
    await click('Back to room');
    await p.locator('.clinic nav button:enabled').first().waitFor();
    const canvas = p.locator('.clinic-stage canvas');
    const shot = async (name) => {
      if (process.env.CART_SHOTS)
        await p.screenshot({ path: '../.roomtest/' + name + '.jpg', quality: 75 });
    };
    const check = async (re) => assert.match(await p.locator('.exam-guide').innerText(), re);
    await click('Views');
    await click('Instrument cart');
    await p.waitForTimeout(1700);
    await shot('cart');
    const picks = await canvas.evaluate((el) => {
      const result = {};
      for (let y = 70; y < 570; y += 20)
        for (let x = 120; x < 1000; x += 20) {
          el.dispatchEvent(
            new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse' }),
          );
          if (el.dataset.pickup) (result[el.dataset.pickup] ??= []).push([x, y]);
        }
      return Object.fromEntries(
        Object.entries(result).map(([k, v]) => [k, v[Math.floor(v.length / 2)]]),
      );
    });
    console.log(picks);
    assert.equal(Object.keys(picks).length, 6);
    await p.mouse.click(...picks.stethoscope);
    await p.waitForTimeout(1500);
    await p.mouse.move(590, 290);
    await shot('scope');
    await click('Heart');
    await check(/Heart/);
    await click('Bowel sounds');
    await check(/Bowel/);
    for (const [id, site, reading] of [
      ['Reflex hammer', 'Right knee', /extension/],
      ['Penlight', 'Face', /illuminated/],
      ['Pulse oximeter', 'Left finger', /99%/],
      ['Hands', 'Lower abdomen', /suprapubic/],
      ['Thermometer', 'Mouth', /37.2/],
      ['BP cuff', 'Right arm', /112/],
    ]) {
      await click('Tools');
      await click(id);
      await click(site);
      await check(reading);
      if (id === 'Reflex hammer') {
        await p.waitForTimeout(450);
        await click('Left knee');
        await check(/Left knee.*extension/);
        await p.waitForTimeout(450);
        assert.equal(await canvas.getAttribute('data-equipped'), 'hammer');
      }
      console.log('OK', id);
    }
    await click('Tablet');
    await click('Visit timeline');
    assert.match(await p.locator('.clinic-menu').innerText(), /Pulse oximetry/);
    await p.setViewportSize({ width: 390, height: 844 });
    await click('Tools');
    await p.waitForTimeout(1400);
    await shot('cart-mobile');
    await click('Pulse oximeter');
    await click('Right finger');
    await check(/78/);
    assert.deepEqual(errors, []);
    console.log('PASS instruments');
  } finally {
    await b.close();
  }
})();
