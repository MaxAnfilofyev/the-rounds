const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    const maps = require('../src/data/scienceMaps.json');
    for (const id of [...Object.keys(maps), 'pcp_003_asthma']) {
      const width = Number(id[6]) % 2 ? 390 : 1287;
      const diagram = maps[id];
      const expand = diagram ? 'Expand science illustration' : 'Expand airway illustration';
      const page = await browser.newPage({ viewport: { width, height: 776 } });
      page.setDefaultTimeout(25000);
      const click = name => page.getByRole('button', { name, exact: true }).first().click();

      await page.goto(process.env.HANNAH_URL || 'http://127.0.0.1:5195/?voice=phonon');
      await page.getByLabel('Switch clinical case').first().selectOption(id);
      await click('Enter 3D room');
      await click('Back to room');
      await click('Talk');
      await click('Dr. Noor');
      const chat = page.locator('#science-tutor-input:visible');
      await chat.fill('How does this happen?');
      await click('Show me the science');
      const science = page.locator('.science-workspace-scroll:visible');
      await science.waitFor();
      await click(expand);
      const map = page.locator('.airway-map');
      await map.locator('img').evaluate(img => img.decode());
      for (const label of diagram?.points.map(p => p.title) ?? ['Inside the lungs','Easy airflow','Why you hear a wheeze','How a rescue inhaler helps']) {
        await click(label);
        const texts = new Set();
        for (const lens of ['Anatomy','Biology','Physics','Chemistry','Overview']) {
          await click(lens);
          texts.add(await page.locator('.airway-caption p').innerText());
        }
        assert.equal(texts.size,5);
        assert.equal(await page.locator('.airway-caption h2').innerText(),label);
      }
      if (!diagram || id.includes('pneumonia')) {
        const patient = diagram ? 'Right lower back' : 'Patient';
        await click('Normal');
        await click(patient);
        await click('Stop '+patient);
      }
      await page.keyboard.press('Escape');
      await map.waitFor({state:'hidden'});
      await click('Chat with Dr. Noor');
      assert.equal(await chat.inputValue(), 'How does this happen?');
      await click('Back to room');
      if (!diagram || id.includes('pneumonia')) {
        await click('Tools');
        await click('Stethoscope');
        await click(diagram ? 'Right lower back' : 'Left lung');
        await page.getByText('What to listen for').click();
        await click('Compare lung diagrams');
        await click(expand);
        assert.equal(await page.locator('.airway-caption h2').innerText(),diagram?.points[2].title ?? 'Why you hear a wheeze');
      } else {
        await click('Tablet');
        await click('Science diagrams');
        await click(expand);
      }
      await map.waitFor();
      assert.equal(await page.evaluate(src=>performance.getEntriesByType('resource').filter(r=>r.name.endsWith(src)).length,diagram?.src ?? '/media/room4-airways.jpg'),1);
      console.log(id, width, 'passed');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
