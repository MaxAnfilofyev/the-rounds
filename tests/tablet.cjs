const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const width of [1287, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 776 } });
      page.setDefaultTimeout(8000);
      const click = name => page.getByRole('button', { name, exact: true }).first().click();
      const notes = page.locator('.rounds-frame[data-clinic="notes"]');
      await page.goto(process.env.HANNAH_URL || 'http://127.0.0.1:5195/?voice=phonon');
      await page.getByLabel('Switch clinical case').first().selectOption('pcp_005_uti');
      await click('Enter 3D room');
      await click('Back to room');
      await click('Tablet');
      await click('Medical records');
      await notes.waitFor();
      await click('Tablet');
      await click('Lab orders & medications');
      await click('Medications & Care');
      await click('Back to tablet');
      await click('Visit timeline');
      await click('Back to tablet');
      await click('Treatment plan');
      await page.locator('dialog[open]').waitFor({ state: 'hidden' });
      assert.ok(await notes.isVisible());
      await click('Tablet');
      await click('Differential diagnosis');
      await click('Tablet');
      await page.keyboard.press('Escape');
      await page.locator('dialog[open]').waitFor({ state: 'hidden' });
      assert.ok(await notes.isVisible());
      await click('Tablet');
      await click('Chat with Dr. Noor');
      const chat = page.locator('#science-tutor-input:visible');
      await chat.fill('How does this happen?');
      await click('Show me the science');
      const science = page.locator('.science-workspace-scroll:visible');
      await science.waitFor();
      assert.match(await science.innerText(), /Urinary Tract/);
      await click('Chat with Dr. Noor');
      assert.equal(await chat.inputValue(), 'How does this happen?');
      await click('Tablet');
      await click('Findings');
      await notes.waitFor();
      await click('Back to room');
      await click('Tablet');
      await click('Lab orders & medications');
      await click('Back to tablet');
      await click('Medical records');
      await notes.waitFor();
      await click('Tablet');
      await click('Science diagrams');
      await science.waitFor();
      await click('Chat with Dr. Noor');
      await chat.waitFor();
      console.log(width, 'passed');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
