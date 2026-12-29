const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const width of [1440,1287,390]) {
      const page = await browser.newPage({ viewport: { width, height: width === 1440 ? 920 : 776 } });
      page.setDefaultTimeout(5000);
      const click = name => page.getByRole('button', { name, exact: true }).first().click();

      await page.goto(process.env.HANNAH_URL || 'http://127.0.0.1:5195/?voice=phonon');
      await page.getByLabel('Switch clinical case').first().selectOption('pcp_003_asthma');
      assert.equal(await page.getByText('Family follow-up with Maya').count(),0);
      await click('Start visit');
      for (const dialog of await page.locator('dialog[open]').all()) await dialog.evaluate(el => el.close());
      const mobile = width !== 1440;
      if (mobile) await page.locator('.mobile-case-summary-btn').click();
      const menu = page.locator(mobile ? '#mobile-case-select' : '#desktop-case-select');
      const labels = await menu.locator('option').allTextContents();
      assert.deepEqual(labels.slice(0,9).map(x=>x.split(' · ')[0]),Array.from({length:9},(_,i)=>'Case #'+(i+1)));
      assert.equal(labels[9],'Family follow-up · Maya’s sore throat');
      await menu.selectOption('followup');
      await page.getByText('Optional practice after Case #2 · Sore throat').waitFor();
      console.log(width, 'passed');
      await page.close();
    }
  } finally { await browser.close(); }
})();
