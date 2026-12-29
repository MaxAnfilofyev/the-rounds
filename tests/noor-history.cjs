const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const width of [1287,390]) {
      const page = await browser.newPage({ viewport: { width, height: 776 } });
      page.setDefaultTimeout(25000);
      const click = name => page.getByRole('button', { name, exact: true }).first().click();

      await page.goto(process.env.HANNAH_URL || 'http://127.0.0.1:5195/?voice=phonon');
      const field = page.locator('#science-tutor-input:visible');
      const open = async () => {
        await click('Talk');
        await click('Dr. Noor');
        await field.waitFor();
      };
      const enter = async id => {
        await page.getByLabel('Switch clinical case').first().selectOption(id);
        await click('Enter 3D room');
        await click('Back to room');
        await open();
      };
      const question = 'Why does wheezing sound musical?';
      const draft = 'What about breathing out?';
      const thread = page.locator('.science-tutor-shell:visible .thread-scroll');
      const check = async () => {
        assert.equal(await field.inputValue(), draft);
        assert.ok((await thread.innerText()).includes(question));
        assert.equal(await thread.locator('.science-msg--tutor').count(), 2);
      };
      await enter('pcp_003_asthma');
      await field.fill(question);
      await field.press('Enter');
      await thread.locator('.science-msg--tutor').nth(1).waitFor();
      await field.fill(draft);
      await click('Back to room');
      await open();
      await check();
      await click('Tablet');
      await click('Consult Dr. Chen');
      await page.locator('#unified-chat-input:visible').waitFor();
      await click('Tablet');
      await click('Chat with Dr. Noor');
      await check();
      await page.reload();
      await enter('pcp_005_uti');
      assert.equal(await field.inputValue(), '');
      assert.ok(!(await thread.innerText()).includes(question));
      await page.reload();
      await enter('pcp_003_asthma');
      await check();
      console.log(width, 'passed');
      await page.close();
    }
  } finally { await browser.close(); }
})();
