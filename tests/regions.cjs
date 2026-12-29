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
    if (!other) await p.getByLabel('Switch clinical case').first().selectOption('pcp_005_uti');
    await click('Enter 3D room');
    await click('Back to room');
    await p.locator('.clinic nav button:enabled').first().waitFor();
    const canvas = p.locator('.clinic-stage canvas');
    async function scan() {
      await p.waitForTimeout(1600);
      return canvas.evaluate((el) => {
        const regions = {};
        const b = el.getBoundingClientRect();
        for (let y = 50; y < b.height - 65; y += 10)
          for (let x = 60; x < b.width - 55; x += 10) {
            el.dispatchEvent(
              new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse' }),
            );
            if (el.dataset.region) (regions[el.dataset.region] ??= []).push([x, y]);
          }
        return Object.fromEntries(
          Object.entries(regions).map(([key, v]) => [key, v[Math.floor(v.length / 2)]]),
        );
      });
    }
    const sites = await scan();
    console.log(sites);
    async function open(name, coords = sites) {
      const [x, y] = coords[name];
      await p.mouse.move(x, y);
      await p.mouse.click(x, y);
      await p.locator('.region-actions').waitFor();
      assert.equal(await p.locator('.region-actions').getAttribute('aria-label'), name);
    }
    if (!process.env.FACE_ONLY) {
      await open('Head');
      await p.getByRole('button', { name: 'Eyes', exact: true }).waitFor();
      await click('Close region');
      await open('Abdomen');
      for (const label of [
        'Inspect',
        'Palpate',
        'Auscultate',
        'Percuss',
        'Zoom closer',
        'Clinical photo',
      ]) {
        assert.equal(
          await p.locator('.region-actions').getByRole('button', { name: label, exact: true }).count(),
          1,
        );
      }
      await click('Inspect');
      assert.equal(await p.locator('.exam-view:visible').count(), 0);
      await click('Views');
      await click('Room');
      await open('Abdomen', await scan());
      await click('Percuss');
      assert.match(await p.locator('.exam-guide').innerText(), /hollow/);
      await click('Views');
      await click('Room');
      await open('Abdomen', await scan());
      await click('Auscultate');
      assert.match(await p.locator('.exam-guide').innerText(), /Bowel/);
      await click('Views');
      await click('Room');
      await open('Abdomen', await scan());
      await click('Palpate');
      await click('Lower abdomen');
      assert.match(await p.locator('.exam-guide').innerText(), other ? /soft/i : /suprapubic/i);
      await click('Done');
      await click('Examine');
      await click(/^Position/);
      await click('Lie on stomach');
      const prone = await scan();
      console.log(prone);
      await open('Upper back', prone);
      await click('Zoom closer');
      await click('Examine');
      await click(/^Position/);
      await click('Sit');
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.route('**/api/exam-image', (route) => route.abort());
    await open('Head', await scan());
    await click('Eyes');
    assert.equal(await p.locator('.exam-view:visible').count(), 0);
    await p.waitForTimeout(950);
    if (process.env.CLOSEUP) await p.screenshot({ path: '../.roomtest/eyes.jpg' });
    await click('Clinical photo');
    const field = p.getByLabel('Choose a body area to inspect');
    await field.waitFor();
    assert.equal(await field.inputValue(), 'eyes');
    await p.getByText('Compare with case findings').waitFor();
    await field.selectOption('retina');
    await p.getByText('Compare with case findings').click();
    await p.getByText(/Simulated fundus view/).waitFor();
    await click('Back to room');
    await click('Room');
    await open('Head', await scan());
    await click('Ears');
    await p.waitForTimeout(950);
    if (process.env.CLOSEUP) await p.screenshot({ path: '../.roomtest/ear.jpg' });
    await click('View left ear');
    await click('Clinical photo');
    await field.waitFor();
    assert.equal(await field.inputValue(), 'outer ear');
    assert.deepEqual(errors, []);
    console.log('PASS regions');
  } finally {
    await b.close();
  }
})();
