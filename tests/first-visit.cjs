const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const width of [1287, 390]) {
      const p = await browser.newPage({ viewport: { width, height: 776 } });
      p.setDefaultTimeout(12000);
      p.on('pageerror', e => console.error(e.message));
      const click = name => p.getByRole('button', { name, exact: true }).first().click();
      await p.goto('http://127.0.0.1:5195/?voice=phonon');
      await click('Start guided visit');
      for (const label of ['Talk', 'Ask Evelyn', 'May I take a look?', 'Views', 'Legs',
        'Examine', 'Tools', 'Wash hands', 'Rinse and pat dry', 'Apply bandage', 'Talk',
        'Share when to get help', 'Check in with Jo', 'Tablet', 'Finish visit']) {
        if (label === 'Tools') await p.getByLabel('Small surface scrape').waitFor();
        if (label === 'Apply bandage') await p.getByLabel('Clean scrape').waitFor();
        if (['Talk', 'Views', 'Examine', 'Tools', 'Tablet'].includes(label)) {
          await p.locator('nav button[aria-current=step]').waitFor();
          assert.equal(await p.locator('nav button[aria-current=step]').innerText(), label);
        }
        await click(label);
        if (process.env.KNEE_SHOTS && ['Examine','Rinse and pat dry','Apply bandage'].includes(label)) {
          await p.waitForTimeout(1100);
          await p.screenshot({path: 'adult.local/knee-' + width + '-' + label.split(' ')[0] + '.png',
            clip:width === 390 ? {x:0,y:0,width,height:600} : {x:375,y:40,width:480,height:355}});
        }
        if (label === 'Apply bandage') await p.getByLabel('Bandage covering the scrape').waitFor();
      }
      await p.getByText('What to practice', { exact: true }).first().waitFor();
      await p.reload();
      await p.getByRole('button', { name: 'Enter 3D room' }).waitFor();
      await p.getByLabel('Switch clinical case').first().selectOption('practice');
      await click('Start guided visit');
      await click('Back to cases');
      await p.getByLabel('Switch clinical case').first().selectOption('pcp_003_asthma');
      await p.getByRole('button', { name: 'Enter 3D room' }).waitFor();
      if (width === 1287) {
        await click('Enter 3D room');
        await click('Back to room');
        await click('Room 4');
        await click('Switch rooms');
        await p.getByLabel('Choose another room').selectOption('pcp_009_wrist');
        await click('Switch and open briefing');
        await click('Enter 3D room');
        await click('Back to room');
        await click('Room 10');
        await p.getByRole('button', { name: 'Finish visit', exact: true }).waitFor();
      }
      console.log(width, 'passed');
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
