const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(12000);
    const click = name => p.getByRole('button', { name, exact: true }).first().click();
    await p.goto('http://127.0.0.1:5195/?voice=phonon');
    await p.getByLabel('Switch clinical case').first().selectOption('pcp_005_uti');
    await click('Enter 3D room');
    await click('Back to room');
    await p.locator('.clinic nav button:enabled').first().waitFor();
    for (const name of ['Hannah', 'Dr. Noor']) {
      await click('Talk');
      await click(name);
      const field = p.locator('textarea.chat-input:visible').first();
      await p.locator('.thread-scroll:visible .msg-row .msg-bubble .msg-author').first().waitFor();
      if (name === 'Dr. Noor') {
        await click('Explore topics');
        await click('Hide topics');
      }
      for (const width of [1287, 390]) {
        await p.setViewportSize({ width, height: 776 });
        await field.fill('');
        await field.fill('Hi');
        const initial = (await field.boundingBox()).height;
        const send = p.locator('.composer-input-row:visible button[type=submit]').first();
        assert.equal(await send.innerText(), 'Send');
        const box = await send.boundingBox();
        assert.ok(box.x + box.width <= width);
        await field.fill('x'.repeat(220));
        assert.ok((await field.boundingBox()).height > initial);
        assert.ok(await field.evaluate(f => f.scrollWidth <= f.clientWidth));
        await field.press('Shift+Enter');
        assert.ok((await field.inputValue()).includes('\n'));
        await field.fill('Hi');
        assert.equal((await field.boundingBox()).height, initial);
        console.log(name, width, 'passed');
      }
      await field.evaluate(f => f.form.addEventListener('submit', e => {
        e.preventDefault();
        e.stopPropagation();
        f.dataset.sent = 'yes';
      }, { once: true }));
      await field.press('Enter');
      assert.equal(await field.getAttribute('data-sent'), 'yes');
      await click('Back to room');
    }
  } finally {
    await browser.close();
  }
})();
