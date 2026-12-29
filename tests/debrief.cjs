const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const cases = require('node:fs').readdirSync(__dirname + '/../src/data/cases')
      .filter(name => name.endsWith('.json')).map(name => require('../src/data/cases/' + name));
    for (const file of cases) for (const width of file.case_id === 'pcp_003_asthma' ? [1287, 390] : [1287]) {
      console.log(file.case_id);
      const page = await browser.newPage({ viewport: { width, height: 776 } });
      page.setDefaultTimeout(9000);
      const click = name => page.getByRole('button', { name, exact: true }).first().click();

      await page.goto(process.env.HANNAH_URL || 'http://127.0.0.1:5195/?voice=phonon');
      await page.getByLabel('Switch clinical case').first().selectOption(file.case_id);
      await click('Enter 3D room');
      await click('Back to room');
      if (width === 390) {
        for (const [tool, ...sites] of [['Thermometer','Mouth','Mouth'], ['Stethoscope','Left lung','Right lung','Heart']]) {
          await click('Tools');
          await click(tool);
          await page.waitForTimeout(1000);
          for (const site of sites) await click(site);
        }
      }
      if (width === 390) {
        await click('Room 4');
        await click('Switch rooms');
        await page.getByLabel('Choose another room').selectOption('pcp_009_wrist');
        await click('Stay in this room');
        await click('Room 4');
        await click('Finish visit');
      } else {
        await click('Tablet');
        await click('Treatment plan');
      }
      await page.getByPlaceholder(/Write a possibility/).fill(file.case_id === 'pcp_003_asthma' ? 'Asthma' : file.soap_ground_truth.diagnosis);
      await click('Add');
      await page.locator('#action-plan-cat').selectOption(file.soap_ground_truth.plan.category);
      await page.locator('.pane-slot--notes input[type=checkbox]').first().check();
      await click('Back to room');
      if (width === 390) {
        await click('Room 4');
        await click('Finish visit');
      } else {
        await click('Tablet');
        await click('Finish case & review');
      }
      if (width !== 390) await click('Finish & Debrief Anyway');
      const pane = page.locator('dialog[open] .debrief-content-pane');
      await pane.waitFor();
      const review = await pane.innerText();
      assert.doesNotMatch(review, /object Object/);
      if (file.case_id === 'pcp_003_asthma') assert.doesNotMatch(review, /otoscope/i);
      assert.match(review, /Diagnosis Aligned/);
      assert.match(review, /fits this case/);
      assert.match(review, /What to practice next/);
      assert.match(review, width === 390 ? /2\/2 priority checks/i : /0\/2 priority checks/i);
      const timeline = pane.locator('.visit-review details').filter({ hasText: 'Visit timeline' });
      await timeline.locator('summary').click();
      if (width === 390) assert.match(await timeline.innerText(), /wheez/i);
      console.log(width, 'passed');
      await page.close();
    }
  } finally { await browser.close(); }
})();
