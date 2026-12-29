const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function visit(browser, mode) {
  const phone = mode === 'webgl2';
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1250, height: 760 },
    hasTouch: phone,
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/api/exam-image', (route) => route.fulfill({ status: 503 }));
  if (mode === 'unavailable') {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'gpu', { value: undefined });
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (name, ...args) {
        return name === 'webgl2' ? null : get.call(this, name, ...args);
      };
    });
  }
  const button = (name) => page.getByRole('button', { name, exact: true }).first();
  const click = (name) => button(name).click();
  const back = () => click('Back to room');
  const exam = async (name) => {
    await click(name === 'Neck nodes' ? 'Examine' : 'Tools');
    await click(name);
  };
  const record = () =>
    page
      .getByRole('button', { name: /Record to Case Notes/ })
      .first()
      .click();
  await page.goto((process.env.ROOM_URL || 'http://127.0.0.1:5186/') + (phone ? '?webgl2' : ''));
  const selector = page.locator('select[aria-label="Switch clinical case"]').first();
  await selector.waitFor({ state: 'attached' });
  assert.ok((await selector.locator('option').count()) >= 7);
  await selector.selectOption('pcp_002_strep');
  await click('Enter 3D room');
  if (mode === 'unavailable') {
    await button('3D room').waitFor();
    assert.equal(await page.locator('.clinic').count(), 0);
  } else {
    const canvas = page.locator('.clinic canvas');
    await canvas.waitFor();
    await back();
    const backend = await canvas.getAttribute('data-backend');
    if (phone) assert.equal(backend, 'webgl2');
    console.log(mode, backend);
    if (!phone) {
      // Hit the characters on the canvas, independently of the accessible controls.
      for (const [x, y] of [
        [580, 269],
        [949, 317],
      ]) {
        await canvas.click({ position: { x, y } });
        await page.locator('.pane-slot--talk').waitFor();
        await back();
        await page.waitForTimeout(150);
      }
    }
    await click('Room 3');
    await click('Show targets');
    await click('Maya');
    await back();
    await click('Room 3');
    await click('Hide targets');
    for (const person of ['Raj · Dad', 'Dr. Chen', 'Dr. Noor']) {
      await click('Talk');
      await click(person);
      await page.locator('.pane-slot--talk').waitFor();
      await back();
    }
    await exam('Thermometer');
    await record();
    await back();
    for (const area of phone ? ['neck', 'throat'] : ['throat', 'neck']) {
      await exam(area === 'neck' ? 'Neck nodes' : 'Penlight · Throat');
      await button('Zoom in on ' + area).waitFor();
      if (area === 'neck') await click('Palpate below the jaw on both sides');
      if (area === (phone ? 'neck' : 'throat')) {
        assert.equal(await page.getByRole('button', { name: /Record to Case Notes/ }).count(), 0);
        await back();
      }
    }
    await record();
    await back();
    await click('Tablet');
    await click('Rapid strep');
    await record();
    await back();
    if (!phone) {
      await click('Room 3');
      await click('← 2D visit');
      await page
        .locator('.pane-slot--notes')
        .getByText(/POSITIVE/)
        .first()
        .waitFor();
      await click('3D room');
      await back();
      await canvas.waitFor();
    }
    await click('Tablet');
    assert.match(await page.locator('.tablet-heading').innerText(), /6\/20/);
    await click('Medical records');
    await page.getByPlaceholder(/Write a possibility/).fill('Strep throat');
    await click('Add');
    await page.locator('.pane-slot--notes select').last().selectOption({ index: 1 });
    await page.locator('.pane-slot--notes input[type=checkbox]').nth(1).check();
    await click('Finish Case & View Debrief');
    await page
      .getByText(/Diagnosis Aligned/)
      .first()
      .waitFor();
    await page.getByRole('button', { name: /Next:/ }).first().click();
    await page.locator('.clinic').waitFor({ state: 'detached' });
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(mode, 'passed');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const mode of ['unavailable', 'default', 'webgl2']) await visit(browser, mode);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
